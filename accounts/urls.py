from django.urls import path

from .views import (
    CollegeLoginView,
    CollegeTokenRefreshView,
    CurrentUserView,
    AdminUserListCreateView,
    AdminUserDetailView,
    AdminResetUserPasswordView,
    ChangePasswordView,
)


urlpatterns = [

    path(
        'login/',
        CollegeLoginView.as_view(),
        name='login'
    ),

    path(
        'token/refresh/',
        CollegeTokenRefreshView.as_view(),
        name='token-refresh'
    ),

    path(
        'me/',
        CurrentUserView.as_view(),
        name='current-user'
    ),

    # ADMINISTRATOR: CREATE AND VIEW USERS
    path(
        'users/',
        AdminUserListCreateView.as_view(),
        name='admin-users'
    ),

    # ADMINISTRATOR: UPDATE USER DETAILS AND STATUS
    path(
        'users/<int:user_id>/',
        AdminUserDetailView.as_view(),
        name='admin-user-detail'
    ),

    # ADMINISTRATOR: RESET USER PASSWORD
    path(
        'users/<int:user_id>/reset-password/',
        AdminResetUserPasswordView.as_view(),
        name='admin-reset-user-password'
    ),

    # CHANGE PASSWORD
    path(
        'change-password/',
        ChangePasswordView.as_view(),
        name='change-password'
    ),

]