export const urls = {
    dashboard: () => '/',
    categories: () => '/categories',
    tags: () => '/tags',
    users: () => '/users',
    profile: () => '/profile',
    login: () => '/login',
    forgotPassword: () => '/forgot-password',
    resetPassword: () => '/reset-password',
    activate: () => '/activate',
    profileAvatarApi: () => '/api/profile/avatar',
}

export const AUTH_PATHS = [
    urls.login(),
    urls.forgotPassword(),
    urls.resetPassword(),
    urls.activate(),
]
