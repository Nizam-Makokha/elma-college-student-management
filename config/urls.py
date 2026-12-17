
from django.contrib import admin
from django.urls import path, include

urlpatterns = [
    path('admin/', admin.site.urls),

    path('api/accounts/', include('accounts.urls')),

    # Students and enrollments
    path('api/', include('students.urls')),

    # Courses
    path('api/courses/', include('courses.urls')),

    # Finance
    path('api/finance/', include('finance.urls')),

    # Examinations
    path('api/examinations/', include('examinations.urls')),
    
    # Classrooms
    path('api/classrooms/', include('classrooms.urls')),
    
    # Elections
    path('api/elections/', include('elections.urls')),
]
