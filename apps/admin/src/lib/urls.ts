export const urls = {
    dashboard: () => '/',
    login: () => '/login',
    forgotPassword: () => '/forgot-password',
    resetPassword: () => '/reset-password',
}

export const AUTH_PATHS = [urls.login(), urls.forgotPassword(), urls.resetPassword()]
