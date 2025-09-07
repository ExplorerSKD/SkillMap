
import { AppHeader } from '@/components/app-header';

export default function TermsOfServicePage() {
  return (
    <>
      <AppHeader />
      <main className="container py-12">
        <div className="max-w-3xl mx-auto prose">
          <h1>Terms of Service</h1>
          <p>
            This is a placeholder for your terms of service. You should update
            this page with your own terms.
          </p>
          <h2>1. Acceptance of Terms</h2>
          <p>
            By accessing or using the SkillMap service, you agree to be bound by
            these Terms of Service.
          </p>
          <h2>2. Description of Service</h2>
          <p>
            SkillMap provides users with AI-powered interactive mind maps for
            learning purposes.
          </p>
          <h2>3. User Conduct</h2>
          <p>
            You agree not to use the service for any unlawful purpose or in any
            way that might harm, disrupt, or impair the service.
          </p>
        </div>
      </main>
    </>
  );
}
