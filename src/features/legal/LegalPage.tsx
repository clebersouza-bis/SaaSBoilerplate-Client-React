import { Link } from '@tanstack/react-router';
import { ArrowLeft, Building2 } from 'lucide-react';
import { LEGAL } from './legal-config';

type Section = { title: string; body: (string | string[])[] };

const { product, company, companyAddress, governingState, legalEmail, privacyEmail } = LEGAL;

const TERMS: Section[] = [
  {
    title: '1. Agreement',
    body: [
      `These Terms of Service ("Terms") govern access to and use of ${product}, a hotel operations software service provided by ${company} ("we", "us"). By creating an account, starting a trial or using the service, the person accepting these Terms agrees to them on behalf of the business they represent ("Customer"). If you do not have authority to bind that business, do not use the service.`,
      `${product} is offered to businesses located in the United States. It is not intended for consumers or for personal, family or household use.`,
    ],
  },
  {
    title: '2. The service',
    body: [
      `${product} helps hotel teams run daily operations: front desk arrivals and departures, housekeeping plans and inspections, maintenance and guest request tickets, lost and found, notifications and related reports. We may improve, add or remove features over time. We will not materially reduce the core functionality of a paid plan during a paid term.`,
    ],
  },
  {
    title: '3. Accounts and users',
    body: [
      'Customer is responsible for its account administrators, for the users it invites, for the roles and hotel access it gives them, and for keeping credentials confidential. Customer must notify us promptly of any unauthorized use.',
      'Users must be at least 18 years old.',
    ],
  },
  {
    title: '4. Trial, fees and billing',
    body: [
      'New accounts start with a free trial of 7 days. At the end of the trial, continued use requires a paid subscription.',
      'Fees are charged per hotel, per room, per billing period (monthly or yearly), at the prices shown when you subscribe or change plans. The number of billed rooms is the greater of the rooms contracted for a hotel and its active rooms, unless your plan says otherwise.',
      'Subscriptions renew automatically for the same period until cancelled. Upgrades take effect immediately and are prorated; downgrades take effect at the end of the current period. Payments are processed by our payment provider (Stripe); you authorize recurring charges to the payment method on file.',
      'Fees are exclusive of taxes. Customer is responsible for applicable sales, use and similar taxes, other than taxes on our income.',
      'If a payment fails, we may suspend access after notice and a grace period. Except where required by law or stated in writing, fees are non-refundable.',
    ],
  },
  {
    title: '5. Cancellation',
    body: [
      'Customer may cancel at any time from the billing page. Cancellation takes effect at the end of the current billing period, and access continues until then.',
      'After termination, Customer may request an export of Customer Data for 30 days. After that period we delete Customer Data from active systems, and from backups within our normal backup cycle, unless the law requires us to keep it.',
    ],
  },
  {
    title: '6. Customer Data',
    body: [
      '"Customer Data" means the data Customer and its users put into the service, including guest names and contact details, stays, room status, tickets, photos and notes.',
      'Customer owns Customer Data. Customer grants us a limited license to host, process and display Customer Data only to provide, secure and support the service and as described in our Privacy Policy. We do not sell Customer Data.',
      'Customer is responsible for having the rights and notices needed to put guest and employee information into the service, and for the accuracy of that information.',
      'For guest and employee personal information in Customer Data, we act as Customer\'s service provider / processor and process it only on Customer\'s documented instructions, including these Terms.',
    ],
  },
  {
    title: '7. Acceptable use',
    body: [
      [
        'Do not use the service to break the law or infringe the rights of others.',
        'Do not upload malware, attempt to access other customers\' data, probe or overload the service, or circumvent security or usage limits.',
        'Do not upload payment card numbers, government ID numbers, health information or other sensitive data the service is not designed to hold.',
        'Do not resell the service or use it to build a competing product.',
      ],
    ],
  },
  {
    title: '8. Security and availability',
    body: [
      'We use reasonable administrative, technical and physical safeguards designed to protect Customer Data, including encryption in transit, access controls and tenant isolation. We will notify Customer without undue delay after becoming aware of a security incident affecting Customer Data, as required by applicable law.',
      'We aim for high availability but do not guarantee uninterrupted service. Planned maintenance will be scheduled to limit disruption.',
    ],
  },
  {
    title: '9. Warranties and disclaimers',
    body: [
      'We warrant that the service will perform materially as described in its documentation. Customer\'s remedy for a breach of this warranty is that we fix the issue or, if we cannot, Customer may terminate and receive a pro-rata refund of prepaid fees for the remaining term.',
      'EXCEPT AS EXPRESSLY STATED IN THESE TERMS, THE SERVICE IS PROVIDED "AS IS" AND WE DISCLAIM ALL OTHER WARRANTIES, EXPRESS OR IMPLIED, INCLUDING MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NON-INFRINGEMENT. Suggestions produced by automated features (such as workload balancing or prioritization) are aids to staff judgment, not guarantees.',
    ],
  },
  {
    title: '10. Limitation of liability',
    body: [
      'TO THE MAXIMUM EXTENT PERMITTED BY LAW, NEITHER PARTY WILL BE LIABLE FOR INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL OR PUNITIVE DAMAGES, OR FOR LOST PROFITS OR REVENUE. EACH PARTY\'S TOTAL LIABILITY ARISING OUT OF THESE TERMS WILL NOT EXCEED THE FEES PAID OR PAYABLE BY CUSTOMER IN THE 12 MONTHS BEFORE THE EVENT GIVING RISE TO THE CLAIM. These limits do not apply to Customer\'s payment obligations or to a party\'s indemnification obligations.',
    ],
  },
  {
    title: '11. Indemnification',
    body: [
      'We will defend Customer against third-party claims that the service infringes a US patent, copyright or trademark, and pay resulting damages awarded. Customer will defend us against third-party claims arising from Customer Data or Customer\'s use of the service in violation of these Terms.',
    ],
  },
  {
    title: '12. Changes to these Terms',
    body: [
      'We may update these Terms. We will give at least 30 days\' notice by email or in the app before material changes take effect. Continued use after the effective date means acceptance.',
    ],
  },
  {
    title: '13. Governing law',
    body: [
      `These Terms are governed by the laws of the State of ${governingState}, without regard to conflict-of-laws rules. The state and federal courts located in ${governingState} have exclusive jurisdiction, and each party consents to them.`,
    ],
  },
  {
    title: '14. Contact',
    body: [`${company}, ${companyAddress}. Email: ${legalEmail}.`],
  },
];

const PRIVACY: Section[] = [
  {
    title: 'Who we are',
    body: [
      `${company} provides ${product}, software that hotels use to run daily operations. This Privacy Policy explains what personal information we collect, how we use it and the choices people have. It applies to our website and app, and to people who use ${product} at work.`,
      `Hotels that use ${product} decide what guest and staff information to put into it. For that information we act as the hotel's service provider (a "processor"): we use it only to provide the service to that hotel. Guests who want to exercise rights over their data should contact the hotel; we will help the hotel respond.`,
    ],
  },
  {
    title: 'Information we collect',
    body: [
      [
        'Account information: name, work email, phone, company name, password (stored hashed), language and time zone.',
        'Customer Data entered by hotels: guest names, contact details and stay dates; rooms and their status; tickets, comments and photos; lost and found records; staff assignments.',
        'Billing information: billing contact, plan and invoices. Card details are collected and stored by our payment provider, Stripe; we do not store full card numbers.',
        'Usage and device information: log data such as IP address, browser type, pages used and timestamps, used for security and to keep the service working.',
        'Cookies: strictly necessary cookies to keep you signed in (a secure session cookie). We do not use advertising cookies.',
      ],
    ],
  },
  {
    title: 'How we use it',
    body: [
      [
        'To provide, maintain and support the service, including notifications you ask for.',
        'To secure accounts and the service, prevent fraud and abuse, and debug problems.',
        'To process payments and send service and billing emails.',
        'To improve the service using aggregated or de-identified information.',
        'To comply with law and enforce our Terms.',
      ],
      'We do not sell personal information and we do not share it for cross-context behavioral advertising.',
    ],
  },
  {
    title: 'Who we share it with',
    body: [
      [
        'Service providers that help us run the service under contract, such as cloud hosting (Microsoft Azure, United States), payment processing (Stripe) and email delivery.',
        'The hotel account the information belongs to, and the users that hotel authorizes.',
        'Authorities, when required by law or to protect rights, safety and security.',
        'A successor in a merger, acquisition or sale of assets, under this Policy\'s protections.',
      ],
    ],
  },
  {
    title: 'Retention',
    body: [
      'We keep account and Customer Data while the account is active. After an account closes, the hotel may export its data for 30 days; we then delete it from active systems and from backups within our normal backup cycle, unless the law requires us to keep it. Billing records are kept as long as tax and accounting law requires.',
    ],
  },
  {
    title: 'Security',
    body: [
      'We protect information with encryption in transit, hashed passwords, role-based access, per-hotel access restrictions, tenant isolation and short-lived links for photos. No system is perfectly secure; we will notify affected customers of a security breach as required by law.',
    ],
  },
  {
    title: 'Your rights and choices',
    body: [
      'Depending on the state you live in (for example California, Colorado, Connecticut, Virginia, Utah, Texas and others with consumer privacy laws), you may have the right to know what personal information we hold about you, to access it, to correct it, to delete it, and to opt out of sale or targeted advertising (we do neither). You will not be discriminated against for exercising these rights.',
      `To make a request about your own account information, email ${privacyEmail}. We will verify your request and answer within the time the law requires (generally 45 days). An authorized agent may submit a request on your behalf with proof of authorization. If we deny your request, you may appeal by replying to our answer.`,
      'If your information was entered by a hotel (for example as a guest), please contact that hotel first; we will support it.',
    ],
  },
  {
    title: 'California notice',
    body: [
      'In the past 12 months we collected the categories of personal information described above (identifiers, commercial information, internet activity, and professional information) for the business purposes described above. We have not sold or shared personal information, and we do not knowingly collect information of people under 16.',
    ],
  },
  {
    title: 'Children',
    body: [`${product} is a business tool for adults and is not directed to children under 13. We do not knowingly collect their personal information.`],
  },
  {
    title: 'Changes and contact',
    body: [
      'We will post updates to this Policy here and, for material changes, notify account administrators by email or in the app.',
      `Questions: ${privacyEmail}, or ${company}, ${companyAddress}.`,
    ],
  },
];

export function LegalPage({ doc }: { doc: 'terms' | 'privacy' }) {
  const sections = doc === 'terms' ? TERMS : PRIVACY;
  const title = doc === 'terms' ? 'Terms of Service' : 'Privacy Policy';

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-6 py-4">
          <Link to="/login" className="flex items-center gap-2 font-semibold">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
              <Building2 className="h-4 w-4 text-white" />
            </span>
            {product}
          </Link>
          <nav className="flex gap-4 text-sm text-muted-foreground">
            <Link to="/legal/terms" className="hover:text-foreground" activeProps={{ className: 'text-foreground font-medium' }}>
              Terms
            </Link>
            <Link to="/legal/privacy" className="hover:text-foreground" activeProps={{ className: 'text-foreground font-medium' }}>
              Privacy
            </Link>
            <Link to="/subscription" className="hover:text-foreground">
              Pricing
            </Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-6 py-10">
        <button type="button" onClick={() => window.history.back()} className="mb-6 flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>
        <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">Last updated: {LEGAL.lastUpdated}</p>
        <div className="mt-8 space-y-8">
          {sections.map((section) => (
            <section key={section.title} className="space-y-3">
              <h2 className="text-lg font-semibold">{section.title}</h2>
              {section.body.map((part, i) =>
                Array.isArray(part) ? (
                  <ul key={i} className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-muted-foreground">
                    {part.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                ) : (
                  <p key={i} className="text-sm leading-relaxed text-muted-foreground">
                    {part}
                  </p>
                )
              )}
            </section>
          ))}
        </div>
      </main>
      <footer className="border-t py-6 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} {company}. All rights reserved.
      </footer>
    </div>
  );
}
