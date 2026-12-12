from django.contrib import admin

from .models import Task, TaskHide

admin.site.register(Task)
admin.site.register(TaskHide)
