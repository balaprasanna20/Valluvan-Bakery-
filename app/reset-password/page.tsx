import { Suspense } from 'react';
import PasswordResetForm from '@/components/password-reset-form';
export default function ResetPasswordPage(){return <Suspense fallback={<main className="storefront reset-password-page">Loading password reset...</main>}><PasswordResetForm/></Suspense>}
