import { CONTACT_EMAIL } from '@/lib/contact';

type EmailLinkProps = {
  email?: string;
  className?: string;
  children?: React.ReactNode;
};

/**
 * Mailto link wrapped in Cloudflare <!--email_off--> / <!--email_on--> markers.
 * Prevents Email Address Obfuscation from rewriting href to /cdn-cgi/l/email-protection
 * (which Ahrefs reports as 404 / broken internal links).
 */
export default function EmailLink({
  email = CONTACT_EMAIL,
  className,
  children,
}: EmailLinkProps) {
  return (
    <>
      <span dangerouslySetInnerHTML={{ __html: '<!--email_off-->' }} />
      <a href={`mailto:${email}`} className={className}>
        {children ?? email}
      </a>
      <span dangerouslySetInnerHTML={{ __html: '<!--email_on-->' }} />
    </>
  );
}
