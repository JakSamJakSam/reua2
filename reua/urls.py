from .views import *
from django.urls import path, include

from .views.general2026 import index2026, water2026, zdolbiniv2026
from .views.news import DetailWaterProjectView, ListWaterProjectView

# app_name = 'reua'

urlpatterns = [
    path('', index2026, name='index'),
    path('water/', water2026, name='water'),
    # path('new-index/', NewIndexView.as_view(), name='new-index'),
    path('feedback/', FeedbackFormView.as_view(), name='feedback'),
    # path('company/', ListCompanyView.as_view(), name='company-list'),
    # path('company/<int:pk>/', DetailCompanyView.as_view(), name='company-item'),
    # path('company/new/', AddCompany.as_view(), name='company-create'),
    # path('investition/', ListInvestitionView.as_view(), name='investition-list'),
    # path('investition/<int:pk>/', DetailinvestitionView.as_view(), name='investition-item'),
    # path('investition/new/', Addinvestition.as_view(), name='investition-create'),
    # path('projects/', ListProjectView.as_view(), name='project-list'),
    # path('projects/<int:pk>/', DetailProjectView.as_view(), name='project-item'),
    # path('water/', WaterView.as_view(), name='water'),
    path('about/', AboutView.as_view(), name='about'),
    path('mariupol/', RebuildView.as_view(), name='mariupol'),
    path('zdolbiniv/', zdolbiniv2026, name='zdolbiniv'),
    path('contacts/', ContactsView.as_view(), name='contacts'),
    path('news/', ListNewsView.as_view(), name='news-list'),
    path('news/<str:slug>/', DetailNewsView.as_view(), name='news-item'),
    path('projects/', ListWaterProjectView.as_view(), name='water-projects'),
    path('projects/<int:pk>/', DetailWaterProjectView.as_view(), name='water-project-item'),
    path('pdf/<int:pk>/', FileView.as_view(), name='pdf-item'),
    # path('pay/ReH2O/', ReH2OPaymentNewView.as_view(), name='Pay_ReH2O'),
    # path('pay/ReCity/', ReCityPaymentNewView.as_view(), name='Pay_ReCity'),
    #
    path('fp/', include('django.contrib.flatpages.urls')),
    #
]

