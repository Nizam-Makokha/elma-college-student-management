from django.contrib.auth.models import User
from django.contrib.auth import update_session_auth_hash

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated

from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from rest_framework_simplejwt.token_blacklist.models import (
    OutstandingToken,
    BlacklistedToken
)

from .models import UserProfile
from .permissions import IsCollegeAdministrator

import secrets

from .serializers import (
    CollegeTokenObtainPairSerializer,
    AdminCreateUserSerializer,
    ChangePasswordSerializer,
    AdminUpdateUserSerializer
)

def blacklist_user_refresh_tokens(user):
    """
    Blacklist all outstanding refresh tokens belonging to a user.
    """

    outstanding_tokens = OutstandingToken.objects.filter(
        user=user
    )

    for token in outstanding_tokens:
        BlacklistedToken.objects.get_or_create(
            token=token
        )

# LOGIN
class CollegeLoginView(TokenObtainPairView):

    serializer_class = CollegeTokenObtainPairSerializer

    permission_classes = [AllowAny]


# REFRESH TOKEN
class CollegeTokenRefreshView(TokenRefreshView):

    permission_classes = [AllowAny]


# CURRENT USER
class CurrentUserView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        profile, _ = UserProfile.objects.get_or_create(
            user=request.user
        )

        if request.user.is_superuser:
            profile.role = 'ADMIN'
            profile.save(update_fields=['role'])

        student = profile.student

        return Response({

            'id': request.user.id,

            'username': request.user.username,

            'email': request.user.email,

            'first_name': request.user.first_name,

            'last_name': request.user.last_name,

            'role': profile.role,

            'must_change_password': profile.must_change_password,

            'student_id': student.id if student else None,

            'admission_number': (
                student.admission_number if student else None
            )

        })


# ADMINISTRATOR: CREATE AND VIEW USERS
class AdminUserListCreateView(APIView):

    permission_classes = [IsCollegeAdministrator]

    def get(self, request):

        users = User.objects.select_related(
            'profile',
            'profile__student'
        ).all().order_by('id')

        results = []

        for user in users:

            profile = getattr(user, 'profile', None)

            results.append({

                'id': user.id,

                'username': user.username,

                'email': user.email,

                'first_name': user.first_name,

                'last_name': user.last_name,

                'role': (
                    'ADMIN' if user.is_superuser
                    else profile.role if profile
                    else None
                ),

                'is_active': user.is_active,

                'student_id': (
                    profile.student_id if profile else None
                )

            })

        return Response(results)

    def post(self, request):

        serializer = AdminCreateUserSerializer(
            data=request.data
        )

        serializer.is_valid(raise_exception=True)

        account = serializer.save()

        user = account['user']

        return Response({

            'message': 'Account created successfully.',

            'user': {

                'id': user.id,

                'username': user.username,

                'email': user.email,

                'role': account['role']

            },

            'temporary_password': account['temporary_password'],

            'must_change_password': True

        }, status=status.HTTP_201_CREATED)


# ADMINISTRATOR: UPDATE USER ACCOUNT
class AdminUserDetailView(APIView):

    permission_classes = [IsCollegeAdministrator]

    def patch(self, request, user_id):

        user = User.objects.filter(
            is_superuser=False
        ).select_related(
            'profile',
            'profile__student'
        ).filter(
            id=user_id
        ).first()

        if not user:
            return Response(
                {'error': 'Account not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        serializer = AdminUpdateUserSerializer(
            user,
            data=request.data,
            partial=True
        )

        serializer.is_valid(raise_exception=True)

        updated_user = serializer.save()

        # Revoke all refresh tokens when an account is deactivated.
        if (
            'is_active' in serializer.validated_data
            and not updated_user.is_active
        ):
            blacklist_user_refresh_tokens(updated_user)

        profile = getattr(updated_user, 'profile', None)

        return Response({

            'message': 'Account updated successfully.',

            'user': {

                'id': updated_user.id,

                'username': updated_user.username,

                'first_name': updated_user.first_name,

                'last_name': updated_user.last_name,

                'email': updated_user.email,

                'role': profile.role if profile else None,

                'is_active': updated_user.is_active

            }

        })


# ADMINISTRATOR: RESET USER PASSWORD
class AdminResetUserPasswordView(APIView):

    permission_classes = [IsCollegeAdministrator]

    def post(self, request, user_id):

        user = User.objects.filter(
            is_superuser=False
        ).filter(
            id=user_id
        ).first()

        if not user:
            return Response(
                {'error': 'Account not found.'},
                status=status.HTTP_404_NOT_FOUND
            )

        if not user.is_active:
            return Response(
                {'error': 'Cannot reset password for an inactive account.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        temporary_password = secrets.token_urlsafe(12)

        user.set_password(temporary_password)

        user.save(update_fields=['password'])

        profile, _ = UserProfile.objects.get_or_create(
            user=user
        )

        profile.must_change_password = True

        profile.save(update_fields=['must_change_password'])
        
        blacklist_user_refresh_tokens(user)

        return Response({

            'message': 'Password reset successfully.',

            'username': user.username,

            'temporary_password': temporary_password,

            'must_change_password': True

        })
        
        
# CHANGE PASSWORD
class ChangePasswordView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request):

        serializer = ChangePasswordSerializer(
            data=request.data,
            context={'request': request}
        )

        serializer.is_valid(raise_exception=True)

        user = request.user

        user.set_password(
            serializer.validated_data['new_password']
        )

        user.save()

        profile, _ = UserProfile.objects.get_or_create(
            user=user
        )

        profile.must_change_password = False

        profile.save(update_fields=['must_change_password'])
        
        blacklist_user_refresh_tokens(user)

        update_session_auth_hash(request, user)

        return Response({

            'message': 'Password changed successfully.',

            'must_change_password': False

        })
