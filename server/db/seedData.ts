import { CyberCategory, CyberExample, QuizQuestion } from '../../src/types/cyber';

export const SEED_CATEGORIES: CyberCategory[] = [
  {
    id: 'phishing',
    name: 'Phishing Attacks',
    slug: 'phishing-attacks',
    description: 'Fake websites, emails and messages designed to steal information.',
    icon: 'Fish',
    recommendedInput: 'url',
    riskTag: 'Credential Theft',
  },
  {
    id: 'otp-fraud',
    name: 'OTP Fraud',
    slug: 'otp-fraud',
    description: 'Scams involving OTP requests and account verification tricks.',
    icon: 'KeyRound',
    recommendedInput: 'text',
    riskTag: 'Account Takeover',
  },
  {
    id: 'upi-fraud',
    name: 'UPI and Payment Fraud',
    slug: 'upi-payment-fraud',
    description: 'Fake payment requests, QR-code scams and payment manipulation.',
    icon: 'QrCode',
    recommendedInput: 'screenshot',
    riskTag: 'Financial Loss',
  },
  {
    id: 'fake-bank',
    name: 'Fake Bank Messages',
    slug: 'fake-bank-messages',
    description: 'Fraudulent banking alerts and account-blocking threats.',
    icon: 'Landmark',
    recommendedInput: 'text',
    riskTag: 'Banking Spoof',
  },
  {
    id: 'job-scams',
    name: 'Job and Employment Scams',
    slug: 'job-employment-scams',
    description: 'Fake recruitment messages, registration fees and fraudulent job offers.',
    icon: 'Briefcase',
    recommendedInput: 'screenshot',
    riskTag: 'Advance Fee',
  },
  {
    id: 'social-media',
    name: 'Social Media Scams',
    slug: 'social-media-scams',
    description: 'Fake profiles, account takeover attempts and impersonation.',
    icon: 'Users',
    recommendedInput: 'screenshot',
    riskTag: 'Impersonation',
  },
  {
    id: 'investment-scams',
    name: 'Investment Scams',
    slug: 'investment-scams',
    description: 'Fraudulent investment promises and unrealistic returns.',
    icon: 'TrendingUp',
    recommendedInput: 'text',
    riskTag: 'High-Return Trap',
  },
  {
    id: 'lottery-scams',
    name: 'Lottery and Prize Scams',
    slug: 'lottery-prize-scams',
    description: 'Fake winning notifications and advance-fee demands.',
    icon: 'Trophy',
    recommendedInput: 'text',
    riskTag: 'Prize Bait',
  },
  {
    id: 'customer-care',
    name: 'Fake Customer Care Scams',
    slug: 'fake-customer-care',
    description: 'Impersonation of customer support representatives.',
    icon: 'Headset',
    recommendedInput: 'screenshot',
    riskTag: 'Support Spoof',
  },
  {
    id: 'malicious-links',
    name: 'Malicious Links and Websites',
    slug: 'malicious-links',
    description: 'Dangerous links, suspicious domains and deceptive websites.',
    icon: 'Link2',
    recommendedInput: 'url',
    riskTag: 'Domain Threat',
  },
];

export const SEED_EXAMPLES: CyberExample[] = [
  {
    categoryId: 'phishing',
    categoryName: 'Phishing Attacks',
    simulationNotice: 'Fictional Educational Simulation — Created strictly for cyber safety training.',
    sampleMessage:
      'Your account has been temporarily suspended. Verify your information immediately using this link: http://secure-verify-account-check.xyz/login',
    sampleUrl: 'http://secure-verify-account-check.xyz/login',
    whyCriminalsUseIt:
      'Attackers mimic trusted brands and create artificial panic so victims click lookalike links and type passwords or card details on fake login pages.',
    warningSigns: [
      'Urgent threat of immediate account suspension',
      'Unfamiliar domain name instead of the official company domain',
      'Unencrypted HTTP link or deceptive subdomains',
      'Generic greeting with a direct login link inside an SMS or email',
    ],
    howToStaySafe: [
      'Never click login links received in unexpected SMS or email alerts.',
      'Open the official app or type the verified website address manually.',
      'Check the exact domain spelling carefully before entering credentials.',
    ],
  },
  {
    categoryId: 'otp-fraud',
    categoryName: 'OTP Fraud',
    simulationNotice: 'Fictional Educational Simulation — Created strictly for cyber safety training.',
    sampleMessage:
      'Dear customer, your bank account will be blocked today due to incomplete verification. Share the 6-digit OTP sent to your mobile to reactivate your account immediately.',
    whyCriminalsUseIt:
      'One-Time Passwords authorize logins and money transfers. By pretending to fix an urgent problem, fraudsters trick victims into handing over the final security barrier.',
    warningSigns: [
      'Direct request to share an OTP over message, phone, or chat',
      'Fear-inducing claim that your account will be closed today',
      'Claiming an OTP is needed to cancel a transaction or verify KYC',
    ],
    howToStaySafe: [
      'Never share an OTP with anyone, including callers claiming to be bank staff.',
      'Banks and payment providers never ask for your OTP to keep an account active.',
      'If someone asks for an OTP, disconnect immediately and contact your bank via its official number.',
    ],
  },
  {
    categoryId: 'upi-fraud',
    categoryName: 'UPI and Payment Fraud',
    simulationNotice: 'Fictional Educational Simulation — Created strictly for cyber safety training.',
    sampleMessage:
      'You have received a payment request of Rs. 4,500 from buyer marketplace. Enter your UPI PIN to receive the money directly into your bank account.',
    whyCriminalsUseIt:
      'Many first-time digital payment users mistakenly think a UPI PIN is required to receive money. Scammers send collect requests or QR codes that actually debit money.',
    warningSigns: [
      'Claiming you must enter a UPI PIN or scan a QR code to receive money',
      'Screen showing "Pay" or "Approve Collect Request" while caller promises a refund',
      'Pressure to complete the transaction quickly while staying on a call',
    ],
    howToStaySafe: [
      'Remember the golden rule: You NEVER enter a UPI PIN or scan a QR code to receive money.',
      'Always read the UPI app prompt carefully before entering your PIN.',
      'Decline unknown collect requests immediately.',
    ],
  },
  {
    categoryId: 'fake-bank',
    categoryName: 'Fake Bank Messages',
    simulationNotice: 'Fictional Educational Simulation — Created strictly for cyber safety training.',
    sampleMessage:
      'ALERT: Your bank KYC has expired and netbanking will be suspended in 2 hours. Update PAN and card details at bit.ly/kyc-bank-update-now.',
    sampleUrl: 'https://bit.ly/kyc-bank-update-now',
    whyCriminalsUseIt:
      'Banking anxiety makes people act hastily. Shortened links hide the true destination website so victims cannot easily tell it is unrelated to their bank.',
    warningSigns: [
      'Sent from a personal 10-digit mobile number rather than an official sender ID',
      'Uses shortened links like bit.ly or tinyurl to mask the website',
      'Tight 2-hour or 24-hour deadline threatening account freeze',
    ],
    howToStaySafe: [
      'Banks never send personal mobile SMS links for urgent KYC updates.',
      'Verify KYC status only inside your official mobile banking app or branch.',
      'Never enter ATM PIN, CVV, or card expiry dates on a web link.',
    ],
  },
  {
    categoryId: 'job-scams',
    categoryName: 'Job and Employment Scams',
    simulationNotice: 'Fictional Educational Simulation — Created strictly for cyber safety training.',
    sampleMessage:
      'Congratulations! You have been selected for a high-paying work-from-home data entry job earning Rs. 35,000/week. Pay a refundable registration fee of Rs. 999 to confirm your position.',
    whyCriminalsUseIt:
      'Job seekers looking for flexible income are lured with effortless high salaries and zero interview requirements, then asked for "registration", "laptop", or "training" deposits.',
    warningSigns: [
      'Job offer received without any genuine application or formal interview',
      'Unrealistic salary for minimal daily effort',
      'Demand for an upfront refundable registration, security, or kit fee',
      'Communication solely over WhatsApp or Telegram from personal numbers',
    ],
    howToStaySafe: [
      'Legitimate employers never charge candidates a registration or onboarding fee.',
      'Verify job openings directly on the company’s official careers page.',
      'Refuse to share Aadhaar, PAN, or bank details before verifying employer legitimacy.',
    ],
  },
  {
    categoryId: 'social-media',
    categoryName: 'Social Media Scams',
    simulationNotice: 'Fictional Educational Simulation — Created strictly for cyber safety training.',
    sampleMessage:
      'Hey! Sorry to bother you, I accidentally locked myself out of my account and sent a recovery link to your number. Can you screenshot or forward that link to me right now?',
    whyCriminalsUseIt:
      'Criminals clone a friend’s profile or hijack an acquaintance’s account, then trick contacts into forwarding password-reset links or lending emergency money.',
    warningSigns: [
      'Urgent plea for money or account recovery codes from a friend’s chat',
      'Account refuses voice/video verification when asked',
      'Asking you to forward an SMS reset link or login verification code',
    ],
    howToStaySafe: [
      'Call your friend directly using their saved phone number before sending codes or money.',
      'Never forward SMS password reset links or 2FA codes to anyone.',
      'Enable two-factor authentication using an authenticator app on social accounts.',
    ],
  },
  {
    categoryId: 'investment-scams',
    categoryName: 'Investment Scams',
    simulationNotice: 'Fictional Educational Simulation — Created strictly for cyber safety training.',
    sampleMessage:
      'Join our exclusive VIP trading group! Guaranteed 40% weekly profits with zero risk through AI crypto signals. Deposit minimum Rs. 5,000 today to start earning.',
    whyCriminalsUseIt:
      'Fake profit screenshots and group chat testimonials build false credibility. Victims see fabricated dashboard balances before withdrawals are blocked with "tax" fees.',
    warningSigns: [
      'Promises of guaranteed high returns with zero financial risk',
      'Pressure to join VIP Telegram/WhatsApp groups quickly',
      'Requests to transfer funds to personal bank accounts or unverified wallets',
    ],
    howToStaySafe: [
      'No legitimate investment guarantees fixed high weekly returns with zero risk.',
      'Check whether investment advisors and platforms are registered with SEBI or RBI.',
      'Be skeptical of unsolicited investment group invitations.',
    ],
  },
  {
    categoryId: 'lottery-scams',
    categoryName: 'Lottery and Prize Scams',
    simulationNotice: 'Fictional Educational Simulation — Created strictly for cyber safety training.',
    sampleMessage:
      'Congratulations! Your mobile number won a Rs. 25,00,000 lucky draw cash prize. Pay a Rs. 2,500 GST processing fee immediately to release your reward.',
    whyCriminalsUseIt:
      'Excitement over an unexpected windfall lowers caution. Fraudsters repeatedly ask for small "processing", "customs", or "tax" payments before disappearing.',
    warningSigns: [
      'Winning a lottery or contest you never entered',
      'Requirement to pay taxes, customs, or processing charges upfront',
      'Contacted via WhatsApp or personal email with poorly formatted certificates',
    ],
    howToStaySafe: [
      'You cannot win a legitimate prize draw you never entered.',
      'Real prize distributors deduct applicable taxes from winnings rather than demanding upfront UPI transfers.',
      'Block the sender and do not share identity documents.',
    ],
  },
  {
    categoryId: 'customer-care',
    categoryName: 'Fake Customer Care Scams',
    simulationNotice: 'Fictional Educational Simulation — Created strictly for cyber safety training.',
    sampleMessage:
      'Official Refund Desk: Your airline ticket refund is pending. Download AnyDesk support app and share the 9-digit remote code with our executive to credit your account.',
    whyCriminalsUseIt:
      'Victims searching online for helpline numbers often encounter fake numbers planted by scammers. They persuade victims to install remote screen-sharing apps to steal banking sessions.',
    warningSigns: [
      'Support agent asks you to install AnyDesk, TeamViewer, or QuickSupport',
      'Found helpline number from an unverified comment or sponsored search ad',
      'Agent asks you to open your banking or UPI app while screen-sharing',
    ],
    howToStaySafe: [
      'Always obtain customer care numbers strictly from the official app or website.',
      'Never install screen-sharing apps at the request of a customer support caller.',
      'Never open banking apps or type PINs while anyone can view your screen.',
    ],
  },
  {
    categoryId: 'malicious-links',
    categoryName: 'Malicious Links and Websites',
    simulationNotice: 'Fictional Educational Simulation — Created strictly for cyber safety training.',
    sampleMessage:
      'Your courier package delivery failed due to incomplete address. Update your address within 12 hours to avoid return: https://indiapost-track-parcel.top/re-schedule',
    sampleUrl: 'https://indiapost-track-parcel.top/re-schedule',
    whyCriminalsUseIt:
      'Deceptive domains combine trusted brand keywords with cheap generic extensions (.top, .xyz, .click) to steal card numbers via tiny "redelivery fees" or install malware.',
    warningSigns: [
      'Domain uses lookalike brand words hyphenated with unrelated extensions (.top, .xyz)',
      'Asks for a small Rs. 10–50 card payment for redelivery',
      'Unexpected delivery notice when you are not expecting a parcel',
    ],
    howToStaySafe: [
      'Verify parcel tracking directly on the official courier website.',
      'Inspect the root domain right before the first single slash (/) carefully.',
      'Avoid downloading unknown APK files from browser links.',
    ],
  },
];

export const SEED_QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1',
    category: 'UPI and Payment Fraud',
    question: 'A buyer on a marketplace sends you a QR code and says scanning it will deposit Rs. 3,000 into your bank account. What should you do?',
    scenario: 'Buyer message: "Scan this QR code and enter your UPI PIN to receive your advance payment."',
    options: [
      'Scan the QR code and enter the UPI PIN to confirm receipt',
      'Refuse immediately because a UPI PIN is only needed to send money, never to receive it',
      'Enter the PIN with Rs. 1 first to test if it works',
      'Share a screenshot of your bank passbook instead',
    ],
    correctIndex: 1,
    explanation: 'You never need to scan a QR code or enter your UPI PIN to receive money. Entering your PIN authorizes money leaving your account.',
  },
  {
    id: 'q2',
    category: 'OTP Fraud',
    question: 'Someone claiming to be from your bank says an unauthorized transaction is happening and asks for the 6-digit OTP to block it. What is the safest response?',
    scenario: 'Caller: "Read out the OTP right now so we can cancel the Rs. 18,000 debit!"',
    options: [
      'Give the OTP quickly before the money is deducted',
      'Read only the first 3 digits of the OTP',
      'Hang up immediately — legitimate bank staff never ask for OTPs',
      'Reply with the OTP via SMS instead of saying it aloud',
    ],
    correctIndex: 2,
    explanation: 'Scammers create panic so you hand over the OTP that actually approves the fraudulent transaction. Hang up and call your bank via its official number.',
  },
  {
    id: 'q3',
    category: 'Phishing Attacks',
    question: 'Which web address is most likely a phishing spoof of a trusted Indian bank?',
    scenario: 'You receive an SMS asking you to update your KYC immediately.',
    options: [
      'https://onlinesbi.sbi/',
      'http://sbi-kyc-urgent-verify.xyz/login',
      'Opening your official bank mobile app directly',
      'Checking your account at a local bank branch',
    ],
    correctIndex: 1,
    explanation: 'Deceptive domains often put a trusted brand name before hyphens with unrelated extensions like .xyz and use unencrypted http://.',
  },
  {
    id: 'q4',
    category: 'Fake Customer Care Scams',
    question: 'A "customer support executive" asks you to install AnyDesk or TeamViewer to process a Rs. 499 refund. What is the risk?',
    scenario: 'Agent: "Download this quick support app and tell me the 9-digit code."',
    options: [
      'No risk; it speeds up bank refunds',
      'It gives the caller remote visibility/control over your screen, OTPs, and banking apps',
      'It only shares your Wi-Fi speed',
      'It automatically locks out scammers',
    ],
    correctIndex: 1,
    explanation: 'Remote access apps let scammers watch your screen, read incoming OTP notifications, and manipulate banking sessions.',
  },
  {
    id: 'q5',
    category: 'Job and Employment Scams',
    question: 'An unsolicited WhatsApp message offers Rs. 40,000/month for simple copy-paste work after paying a Rs. 1,200 "registration fee". What kind of scam is this?',
    scenario: 'Recruiter: "Pay Rs. 1,200 refundable fee today to receive your employee ID."',
    options: [
      'A standard corporate onboarding deposit',
      'An advance-fee job scam',
      'A government skill verification tax',
      'A legitimate remote internship',
    ],
    correctIndex: 1,
    explanation: 'Legitimate employers never ask job applicants to pay registration, security, or training fees before hiring.',
  },
  {
    id: 'q6',
    category: 'Reporting Cybercrime',
    question: 'If you realize money was just stolen via a UPI or banking fraud in India, what immediate action should you take?',
    scenario: 'Unauthorized debit happened 10 minutes ago.',
    options: [
      'Wait 7 days to see if the money returns automatically',
      'Call national helpline 1930 immediately and report on cybercrime.gov.in while alerting your bank',
      'Post your bank account number on social media comments',
      'Install a cleaner app advertised online',
    ],
    correctIndex: 1,
    explanation: 'Reporting financial cyber fraud immediately on helpline 1930 and cybercrime.gov.in helps law enforcement freeze fraudulent transfers quickly.',
  },
];
