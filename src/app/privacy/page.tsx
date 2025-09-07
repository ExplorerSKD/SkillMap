
import { AppHeader } from '@/components/app-header';

export default function PrivacyPolicyPage() {
  return (
    <>
      <AppHeader />
      <main className="container py-12">
        <div className="max-w-3xl mx-auto prose">
          <h1>Privacy Policy</h1>
          <p>
            This is a placeholder for your privacy policy. You should update
            this page with your own terms.
          </p>
          <h2>1. Information We Collect</h2>
          <p>
            We collect information you provide directly to us when you create an
            account, such as your name and email address.
          </p>
          <h2>2. How We Use Your Information</h2>
          <p>
            We use the information we collect to operate, maintain, and provide
            you with the features and functionality of the service.
          </p>
          <h2>3. Sharing of Your Information</h2>
          <p>
            We do not share your personal information with third parties except
            as described in this privacy policy.
          </p>
        </div>
      </main>
    </>
  );
}
