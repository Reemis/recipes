export const urls = {
    dashboard: () => '/',
    users: () => '/users',
    profile: () => '/profile',
    login: () => '/login',
    forgotPassword: () => '/forgot-password',
    resetPassword: () => '/reset-password',
    activate: () => '/activate',
}

export const AUTH_PATHS = [
    urls.login(),
    urls.forgotPassword(),
    urls.resetPassword(),
    urls.activate(),
]
