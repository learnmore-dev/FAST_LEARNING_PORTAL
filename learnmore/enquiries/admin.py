# admin.py
from django import forms
from django.contrib import admin
from django.contrib.auth.models import User
from django.contrib.auth.admin import UserAdmin

class CustomUserCreationForm(forms.ModelForm):
    password1 = forms.CharField(label='Password', widget=forms.PasswordInput)
    password2 = forms.CharField(label='Confirm Password', widget=forms.PasswordInput)
    role = forms.ChoiceField(
        choices=[
            ('intern', 'Intern'),
            ('manager', 'Manager'),
            ('admin', 'Admin'),
        ],
        initial='intern',
        help_text='Admin = full access | Manager = no Master menu | Intern = limited access'
    )

    class Meta:
        model = User
        fields = ('username', 'role', 'password1', 'password2')

    def clean_password2(self):
        p1 = self.cleaned_data.get('password1')
        p2 = self.cleaned_data.get('password2')
        if p1 and p2 and p1 != p2:
            raise forms.ValidationError("Passwords don't match.")
        return p2

    def save(self, commit=True):
        user = super().save(commit=False)
        user.set_password(self.cleaned_data['password1'])

        role = self.cleaned_data.get('role')
        if role == 'admin':
            user.is_superuser = True
            user.is_staff = True
        elif role == 'manager':
            user.is_superuser = False
            user.is_staff = True
        else:  # intern
            user.is_superuser = False
            user.is_staff = False

        if commit:
            user.save()
        return user


class CustomUserChangeForm(forms.ModelForm):
    role = forms.ChoiceField(
        choices=[
            ('intern', 'Intern'),
            ('manager', 'Manager'),
            ('admin', 'Admin'),
        ],
        help_text='Admin = full access | Manager = no Master menu | Intern = limited access'
    )

    class Meta:
        model = User
        fields = ('username', 'email', 'role', 'is_active')

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        # Edit form khulte waqt current role auto-select ho
        if self.instance and self.instance.pk:
            if self.instance.is_superuser:
                self.fields['role'].initial = 'admin'
            elif self.instance.is_staff:
                self.fields['role'].initial = 'manager'
            else:
                self.fields['role'].initial = 'intern'

    def save(self, commit=True):
        user = super().save(commit=False)

        role = self.cleaned_data.get('role')
        if role == 'admin':
            user.is_superuser = True
            user.is_staff = True
        elif role == 'manager':
            user.is_superuser = False
            user.is_staff = True
        else:
            user.is_superuser = False
            user.is_staff = False

        if commit:
            user.save()
        return user


class CustomUserAdmin(UserAdmin):
    add_form = CustomUserCreationForm
    form = CustomUserChangeForm

    # User create karte waqt jo fields dikhenge
    add_fieldsets = (
        (None, {
            'classes': ('wide',),
            'fields': ('username', 'role', 'password1', 'password2', 'is_active'),
        }),
    )

    # User list mein columns
    list_display = ('username', 'email', 'get_role', 'is_active', 'date_joined')
    list_filter = ('is_active', 'is_staff', 'is_superuser')

    # User edit karte waqt jo fields dikhenge
    fieldsets = (
        (None,          {'fields': ('username', 'password')}),
        ('Info',        {'fields': ('email', 'first_name', 'last_name')}),
        ('Role',        {'fields': ('role',)}),
        ('Status',      {'fields': ('is_active',)}),
        ('Dates',       {'fields': ('last_login', 'date_joined')}),
    )

    @admin.display(description='Role')
    def get_role(self, obj):
        if obj.is_superuser:
            return '🔴 Admin'
        elif obj.is_staff:
            return '🟡 Manager'
        return '🟢 Intern'


# Default UserAdmin hata ke CustomUserAdmin lagao
admin.site.unregister(User)
admin.site.register(User, CustomUserAdmin)