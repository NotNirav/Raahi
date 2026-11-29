'use client';

import React from 'react';
import {
  BadgeCheck,
  BellRing,
  Eye,
  KeyRound,
  Languages,
  Map as MapIcon,
  MessagesSquare,
  Route,
  ShieldAlert,
  UserCheck,
  Users,
} from 'lucide-react';
import { usePersona } from '@/context/PersonaContext';

type L3 = { en: string; hi: string; mr: string };

const pick = (lang: 'en' | 'hi' | 'mr', v: L3) => v[lang] ?? v.en;

const STATS: Array<{ value: string; label: L3 }> = [
  { value: '5', label: { en: 'Pune corridors covered', hi: 'पुणे कॉरिडोर शामिल', mr: 'पुण्यातील कॉरिडॉर समाविष्ट' } },
  { value: '16', label: { en: '24/7 verified Safe Havens', hi: '24/7 सत्यापित सुरक्षित आश्रय', mr: '24/7 सत्यापित सुरक्षित आश्रय' } },
  { value: '3', label: { en: 'Pod modes: car, bike, walk', hi: 'पॉड मोड: कार, बाइक, पैदल', mr: 'पॉड मोड: कार, बाइक, पायी' } },
  { value: '3', label: { en: 'Languages: EN / HI / MR', hi: 'भाषाएँ: EN / HI / MR', mr: 'भाषा: EN / HI / MR' } },
];

const FEATURES: Array<{ icon: React.ReactNode; title: L3; body: L3 }> = [
  {
    icon: <MessagesSquare className="h-5 w-5" aria-hidden="true" />,
    title: { en: 'Solidarity Hub with Q&A threads', hi: 'सॉलिडैरिटी हब और प्रश्नोत्तर थ्रेड', mr: 'सॉलिडॅरिटी हब आणि प्रश्नोत्तर थ्रेड' },
    body: {
      en: 'Ask about PGs, routes and wellness. Verified members reply in threads, post anonymously when needed, and every message passes an AI safety check.',
      hi: 'PG, रास्तों और वेलनेस के बारे में पूछें। सत्यापित सदस्य थ्रेड में जवाब देती हैं, ज़रूरत पर गुमनाम पोस्ट कर सकती हैं और हर संदेश AI सुरक्षा जाँच से गुज़रता है।',
      mr: 'PG, मार्ग आणि वेलनेसबद्दल विचारा. सत्यापित सदस्य थ्रेडमध्ये उत्तर देतात, गरज असल्यास अनामिक पोस्ट करता येते आणि प्रत्येक संदेश AI सुरक्षा तपासणीतून जातो.',
    },
  },
  {
    icon: <Users className="h-5 w-5" aria-hidden="true" />,
    title: { en: 'Micro-Commute Pods with live location', hi: 'लाइव लोकेशन के साथ माइक्रो-कम्यूट पॉड', mr: 'लाइव्ह लोकेशनसह मायक्रो-कम्यूट पॉड' },
    body: {
      en: 'Join a 4-wheeler, 2-wheeler or walking pod. Share live location WhatsApp-style, confirm your check-in status and see every co-traveller on one map.',
      hi: '4-व्हीलर, 2-व्हीलर या पैदल पॉड में जुड़ें। WhatsApp जैसी लाइव लोकेशन साझा करें, चेक-इन स्थिति बताएँ और सभी सह-यात्रियों को एक नक्शे पर देखें।',
      mr: '4-व्हीलर, 2-व्हीलर किंवा पायी पॉडमध्ये सामील व्हा. WhatsApp प्रमाणे लाइव्ह लोकेशन शेअर करा, चेक-इन स्थिती सांगा आणि सर्व सहप्रवासी एकाच नकाशावर पहा.',
    },
  },
  {
    icon: <MapIcon className="h-5 w-5" aria-hidden="true" />,
    title: { en: 'Context map with expiring pins', hi: 'समाप्त होने वाले पिन वाला संदर्भ नक्शा', mr: 'कालबाह्य होणाऱ्या पिनसह संदर्भ नकाशा' },
    body: {
      en: 'Community-reported lighting, footpath, crowd and harassment conditions auto-expire in 6–48 hours, so the map never goes stale. Positive spots are shown too.',
      hi: 'समुदाय द्वारा बताई गई रोशनी, फुटपाथ, भीड़ और उत्पीड़न की स्थितियाँ 6–48 घंटों में अपने-आप हट जाती हैं, इसलिए नक्शा कभी पुराना नहीं होता। सकारात्मक स्थान भी दिखते हैं।',
      mr: 'समुदायाने नोंदवलेली प्रकाश, फुटपाथ, गर्दी आणि छेडछाडीची स्थिती 6–48 तासांत आपोआप संपते, त्यामुळे नकाशा कधीच जुना होत नाही. सकारात्मक ठिकाणेही दिसतात.',
    },
  },
  {
    icon: <ShieldAlert className="h-5 w-5" aria-hidden="true" />,
    title: { en: 'Golden-Minute SOS', hi: 'गोल्डन-मिनट SOS', mr: 'गोल्डन-मिनिट SOS' },
    body: {
      en: 'Red SOS with a 5-second cancel window and a Yellow Ping for low-risk moments. Nearby verified peers can respond, and an SMS bridge works even on 2G.',
      hi: '5 सेकंड रद्द करने की सुविधा वाला रेड SOS और कम जोखिम के लिए येलो पिंग। आस-पास की सत्यापित साथी जवाब दे सकती हैं और SMS ब्रिज 2G पर भी चलता है।',
      mr: '5 सेकंद रद्द करण्याच्या सोयीसह रेड SOS आणि कमी धोक्यासाठी येलो पिंग. जवळच्या सत्यापित सहकारी प्रतिसाद देऊ शकतात आणि SMS ब्रिज 2G वरही चालतो.',
    },
  },
  {
    icon: <KeyRound className="h-5 w-5" aria-hidden="true" />,
    title: { en: 'Silent Evidence Vault', hi: 'साइलेंट एविडेंस वॉल्ट', mr: 'सायलेंट एव्हिडन्स व्हॉल्ट' },
    body: {
      en: 'Audio and GPS snapshots are encrypted on your device with AES-GCM, need explicit consent, and auto-delete after 24 hours, 7 days or 30 days.',
      hi: 'ऑडियो और GPS स्नैपशॉट आपके डिवाइस पर AES-GCM से एन्क्रिप्ट होते हैं, स्पष्ट सहमति माँगते हैं और 24 घंटे, 7 या 30 दिन बाद अपने-आप मिट जाते हैं।',
      mr: 'ऑडिओ आणि GPS स्नॅपशॉट तुमच्या डिव्हाइसवर AES-GCM ने एन्क्रिप्ट होतात, स्पष्ट संमती लागते आणि 24 तास, 7 किंवा 30 दिवसांनी आपोआप हटतात.',
    },
  },
  {
    icon: <Route className="h-5 w-5" aria-hidden="true" />,
    title: { en: 'Civic & Campus Pulse', hi: 'सिविक और कैंपस पल्स', mr: 'सिव्हिक आणि कॅम्पस पल्स' },
    body: {
      en: 'AI clusters repeated street reports into SLA tickets with zero personal data. Only the Pune Campus & Civic Admin can update statuses, everyone else tracks progress.',
      hi: 'AI बार-बार आने वाली सड़क रिपोर्टों को बिना किसी निजी डेटा के SLA टिकटों में बदलता है। केवल पुणे कैंपस और सिविक एडमिन स्थिति बदल सकते हैं, बाकी प्रगति देखते हैं।',
      mr: 'AI वारंवार येणाऱ्या रस्त्यांच्या तक्रारींना कोणताही वैयक्तिक डेटा न घेता SLA तिकिटांमध्ये रूपांतरित करते. फक्त पुणे कॅम्पस आणि सिव्हिक अॅडमिन स्थिती बदलू शकतात, इतर प्रगती पाहतात.',
    },
  },
];

const TIERS: Array<{ tier: string; color: string; title: L3; body: L3 }> = [
  {
    tier: 'T1',
    color: '#D97706',
    title: { en: 'Tier 1 · Observer', hi: 'टियर 1 · पर्यवेक्षक', mr: 'टियर 1 · निरीक्षक' },
    body: {
      en: 'Approved by a moderator after manual review. Can read the hub, view the map and report street issues.',
      hi: 'मैन्युअल समीक्षा के बाद मॉडरेटर से स्वीकृत। हब पढ़ सकती हैं, नक्शा देख सकती हैं और सड़क समस्याएँ रिपोर्ट कर सकती हैं।',
      mr: 'मॅन्युअल तपासणीनंतर मॉडरेटरकडून मंजूर. हब वाचू शकतात, नकाशा पाहू शकतात आणि रस्त्यांच्या समस्या नोंदवू शकतात.',
    },
  },
  {
    tier: 'T2',
    color: '#059669',
    title: { en: 'Tier 2 · Verified', hi: 'टियर 2 · सत्यापित', mr: 'टियर 2 · सत्यापित' },
    body: {
      en: 'Aadhaar e-KYC (no raw number stored) or two peer vouches. Unlocks Pods, SOS responding and vouching for others.',
      hi: 'आधार e-KYC (असली नंबर संग्रहीत नहीं) या दो साथी पुष्टियाँ। पॉड, SOS प्रतिक्रिया और दूसरों की पुष्टि खुलती है।',
      mr: 'आधार e-KYC (खरा क्रमांक साठवला जात नाही) किंवा दोन सहकारी पुष्टी. पॉड, SOS प्रतिसाद आणि इतरांची पुष्टी करणे खुले होते.',
    },
  },
  {
    tier: 'T3',
    color: '#9D174D',
    title: { en: 'Tier 3 · Local Moderator', hi: 'टियर 3 · स्थानीय मॉडरेटर', mr: 'टियर 3 · स्थानिक मॉडरेटर' },
    body: {
      en: 'Trusted members who review ID details, mobile number and references of non-Aadhaar applicants, then approve or decline.',
      hi: 'भरोसेमंद सदस्य जो गैर-आधार आवेदकों की ID जानकारी, मोबाइल नंबर और संदर्भ जाँचकर स्वीकृत या अस्वीकृत करती हैं।',
      mr: 'विश्वासू सदस्य ज्या आधार नसलेल्या अर्जदारांचे ID तपशील, मोबाईल क्रमांक आणि संदर्भ तपासून मंजूर किंवा नाकारतात.',
    },
  },
];

const STEPS: Array<{ title: L3; body: L3 }> = [
  {
    title: { en: 'Sign up with your member ID', hi: 'अपनी सदस्य ID से साइन अप करें', mr: 'तुमच्या सदस्य ID ने साइन अप करा' },
    body: {
      en: 'Choose instant Aadhaar e-KYC, or submit mobile number, ID proof and a reference for moderator review.',
      hi: 'तुरंत आधार e-KYC चुनें, या मॉडरेटर समीक्षा के लिए मोबाइल नंबर, ID प्रमाण और एक संदर्भ दें।',
      mr: 'त्वरित आधार e-KYC निवडा, किंवा मॉडरेटर तपासणीसाठी मोबाईल क्रमांक, ID पुरावा आणि संदर्भ द्या.',
    },
  },
  {
    title: { en: 'Get your unique Raahi ID', hi: 'अपनी अनोखी राही ID पाएँ', mr: 'तुमची अनोखी राही ID मिळवा' },
    body: {
      en: 'Every member gets an ID like RAAHI-01, searchable by others to view public, non-anonymous activity.',
      hi: 'हर सदस्य को RAAHI-01 जैसी ID मिलती है, जिसे खोजकर सार्वजनिक, गैर-गुमनाम गतिविधि देखी जा सकती है।',
      mr: 'प्रत्येक सदस्याला RAAHI-01 सारखी ID मिळते, जी शोधून सार्वजनिक, अनामिक नसलेली क्रिया पाहता येते.',
    },
  },
  {
    title: { en: 'Plan the route with context', hi: 'संदर्भ के साथ रास्ता चुनें', mr: 'संदर्भासह मार्ग ठरवा' },
    body: {
      en: 'Check the map, read the AI corridor brief and ask the hub before you leave.',
      hi: 'निकलने से पहले नक्शा देखें, AI कॉरिडोर ब्रीफ पढ़ें और हब में पूछें।',
      mr: 'निघण्यापूर्वी नकाशा पाहा, AI कॉरिडॉर ब्रीफ वाचा आणि हबमध्ये विचारा.',
    },
  },
  {
    title: { en: 'Travel together, stay covered', hi: 'साथ चलें, सुरक्षित रहें', mr: 'सोबत प्रवास करा, सुरक्षित रहा' },
    body: {
      en: 'Join a pod, share live location, and keep SOS and the evidence vault one tap away.',
      hi: 'पॉड में जुड़ें, लाइव लोकेशन साझा करें और SOS व एविडेंस वॉल्ट को बस एक टैप दूर रखें।',
      mr: 'पॉडमध्ये सामील व्हा, लाइव्ह लोकेशन शेअर करा आणि SOS व एव्हिडन्स व्हॉल्ट फक्त एका टॅपवर ठेवा.',
    },
  },
];

const PRIVACY: Array<{ icon: React.ReactNode; text: L3 }> = [
  {
    icon: <Eye className="h-4 w-4" aria-hidden="true" />,
    text: { en: 'Anonymous posts never appear in public member activity.', hi: 'गुमनाम पोस्ट सार्वजनिक सदस्य गतिविधि में कभी नहीं दिखतीं।', mr: 'अनामिक पोस्ट सार्वजनिक सदस्य क्रियेत कधीही दिसत नाहीत.' },
  },
  {
    icon: <BadgeCheck className="h-4 w-4" aria-hidden="true" />,
    text: { en: 'Raw Aadhaar numbers are never stored, only the last 4 digits.', hi: 'असली आधार नंबर कभी संग्रहीत नहीं होते, केवल अंतिम 4 अंक।', mr: 'खरा आधार क्रमांक कधीही साठवला जात नाही, फक्त शेवटचे 4 अंक.' },
  },
  {
    icon: <UserCheck className="h-4 w-4" aria-hidden="true" />,
    text: { en: 'Mobile number and ID details are visible only to Tier-3 moderators.', hi: 'मोबाइल नंबर और ID जानकारी केवल टियर-3 मॉडरेटर को दिखती है।', mr: 'मोबाईल क्रमांक आणि ID तपशील फक्त टियर-3 मॉडरेटरना दिसतात.' },
  },
  {
    icon: <BellRing className="h-4 w-4" aria-hidden="true" />,
    text: { en: 'Raahi gives community context only and never promises a route is safe.', hi: 'राही केवल सामुदायिक संदर्भ देती है और किसी रास्ते के सुरक्षित होने का वादा नहीं करती।', mr: 'राही फक्त सामुदायिक संदर्भ देते आणि कोणताही मार्ग सुरक्षित असल्याचे वचन देत नाही.' },
  },
  {
    icon: <Languages className="h-4 w-4" aria-hidden="true" />,
    text: { en: 'Fully available in English, Hindi and Marathi.', hi: 'अंग्रेज़ी, हिंदी और मराठी में पूरी तरह उपलब्ध।', mr: 'इंग्रजी, हिंदी आणि मराठीमध्ये पूर्णपणे उपलब्ध.' },
  },
];

const FAQ: Array<{ q: L3; a: L3 }> = [
  {
    q: { en: 'I do not want to use Aadhaar. Can I still join?', hi: 'मैं आधार इस्तेमाल नहीं करना चाहती। क्या फिर भी जुड़ सकती हूँ?', mr: 'मला आधार वापरायचा नाही. तरीही सामील होता येईल का?' },
    a: {
      en: 'Yes. Submit your mobile number, a college/workplace/PG ID number and a reference person. A Tier-3 Local Moderator reviews it and approves you as Tier 1.',
      hi: 'हाँ। अपना मोबाइल नंबर, कॉलेज/ऑफिस/PG की ID संख्या और एक संदर्भ व्यक्ति दें। टियर-3 स्थानीय मॉडरेटर समीक्षा कर आपको टियर 1 पर स्वीकृत करती हैं।',
      mr: 'हो. तुमचा मोबाईल क्रमांक, कॉलेज/ऑफिस/PG ID क्रमांक आणि एक संदर्भ व्यक्ती द्या. टियर-3 स्थानिक मॉडरेटर तपासून तुम्हाला टियर 1 म्हणून मंजूर करतात.',
    },
  },
  {
    q: { en: 'Who can change civic ticket statuses?', hi: 'सिविक टिकट की स्थिति कौन बदल सकता है?', mr: 'सिव्हिक तिकिटाची स्थिती कोण बदलू शकते?' },
    a: {
      en: 'Only the Pune Campus & Civic Admin. Commuters can report issues and track status read-only.',
      hi: 'केवल पुणे कैंपस और सिविक एडमिन। यात्री समस्याएँ रिपोर्ट कर सकती हैं और स्थिति केवल देख सकती हैं।',
      mr: 'फक्त पुणे कॅम्पस आणि सिव्हिक अॅडमिन. प्रवासी तक्रारी नोंदवू शकतात आणि स्थिती फक्त पाहू शकतात.',
    },
  },
  {
    q: { en: 'Does live location stay on after I leave a pod?', hi: 'पॉड छोड़ने के बाद क्या लाइव लोकेशन चालू रहती है?', mr: 'पॉड सोडल्यानंतर लाइव्ह लोकेशन चालू राहते का?' },
    a: {
      en: 'No. Leaving a pod removes your location pin and your seat immediately.',
      hi: 'नहीं। पॉड छोड़ते ही आपकी लोकेशन पिन और सीट तुरंत हट जाती है।',
      mr: 'नाही. पॉड सोडताच तुमची लोकेशन पिन आणि जागा लगेच काढली जाते.',
    },
  },
];

const SECTION_TITLES = {
  featuresEyebrow: { en: 'Everything in one place', hi: 'सब कुछ एक जगह', mr: 'सर्वकाही एकाच ठिकाणी' },
  featuresTitle: { en: 'Six tools built around how Pune commutes', hi: 'पुणे की यात्रा के हिसाब से बने छह टूल', mr: 'पुण्याच्या प्रवासानुसार बनवलेली सहा साधने' },
  tiersEyebrow: { en: 'Web of Trust', hi: 'भरोसे का जाल', mr: 'विश्वासाचे जाळे' },
  tiersTitle: { en: 'Three trust tiers keep the community real', hi: 'तीन भरोसा स्तर समुदाय को असली रखते हैं', mr: 'तीन विश्वास स्तर समुदायाला खरे ठेवतात' },
  stepsEyebrow: { en: 'How it works', hi: 'यह कैसे काम करता है', mr: 'हे कसे चालते' },
  stepsTitle: { en: 'From sign-up to safer commute in four steps', hi: 'साइन-अप से सुरक्षित यात्रा तक चार कदम', mr: 'साइन-अपपासून सुरक्षित प्रवासापर्यंत चार पावले' },
  privacyTitle: { en: 'Privacy and safety guardrails', hi: 'गोपनीयता और सुरक्षा के नियम', mr: 'गोपनीयता आणि सुरक्षा नियम' },
  faqTitle: { en: 'Frequently asked questions', hi: 'अक्सर पूछे जाने वाले प्रश्न', mr: 'वारंवार विचारले जाणारे प्रश्न' },
};

export default function LandingExtras() {
  const { lang } = usePersona();
  const l = (lang === 'hi' || lang === 'mr' ? lang : 'en') as 'en' | 'hi' | 'mr';

  return (
    <>
      <section id="stats" className="py-10">
        <div className="mx-auto max-w-6xl px-5 sm:px-8 grid grid-cols-2 lg:grid-cols-4 gap-3">
          {STATS.map((s) => (
            <div key={s.label.en} className="sense-glass rounded-[24px] p-5 text-center">
              <div className="font-editorial text-4xl font-bold text-[#9D174D]">{s.value}</div>
              <p className="mt-1 text-xs font-semibold text-[#5C5563]">{pick(l, s.label)}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="features" className="py-14 sm:py-20">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#9D174D]">{pick(l, SECTION_TITLES.featuresEyebrow)}</p>
          <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1F1B24]">{pick(l, SECTION_TITLES.featuresTitle)}</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <article key={f.title.en} className="sense-glass-strong rounded-[26px] p-6">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#9D174D] shadow-2xs">{f.icon}</span>
                <h3 className="mt-4 text-base font-bold text-[#1F1B24]">{pick(l, f.title)}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#5C5563]">{pick(l, f.body)}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="trust-tiers" className="py-14 sm:py-20">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#9D174D]">{pick(l, SECTION_TITLES.tiersEyebrow)}</p>
          <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1F1B24]">{pick(l, SECTION_TITLES.tiersTitle)}</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {TIERS.map((tr) => (
              <article key={tr.tier} className="sense-glass rounded-[26px] p-6">
                <span
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full text-xs font-extrabold text-white"
                  style={{ background: tr.color }}
                >
                  {tr.tier}
                </span>
                <h3 className="mt-3 text-base font-bold text-[#1F1B24]">{pick(l, tr.title)}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#5C5563]">{pick(l, tr.body)}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="py-14 sm:py-20">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#9D174D]">{pick(l, SECTION_TITLES.stepsEyebrow)}</p>
          <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1F1B24]">{pick(l, SECTION_TITLES.stepsTitle)}</h2>
          <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <li key={s.title.en} className="sense-glass-strong rounded-[26px] p-6">
                <span className="font-editorial text-3xl font-bold text-[#9D174D]">0{i + 1}</span>
                <h3 className="mt-2 text-sm font-bold text-[#1F1B24]">{pick(l, s.title)}</h3>
                <p className="mt-2 text-xs leading-relaxed text-[#5C5563]">{pick(l, s.body)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="privacy" className="py-14 sm:py-20">
        <div className="mx-auto max-w-6xl px-5 sm:px-8 grid gap-8 lg:grid-cols-2">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1F1B24]">{pick(l, SECTION_TITLES.privacyTitle)}</h2>
            <ul className="mt-6 space-y-3">
              {PRIVACY.map((p) => (
                <li key={p.text.en} className="flex items-start gap-3 text-sm text-[#3D3744]">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-[#9D174D] shadow-2xs">{p.icon}</span>
                  <span>{pick(l, p.text)}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1F1B24]">{pick(l, SECTION_TITLES.faqTitle)}</h2>
            <div className="mt-6 space-y-3">
              {FAQ.map((f) => (
                <details key={f.q.en} className="sense-glass rounded-2xl p-4 group">
                  <summary className="cursor-pointer text-sm font-bold text-[#1F1B24]">{pick(l, f.q)}</summary>
                  <p className="mt-2 text-sm leading-relaxed text-[#5C5563]">{pick(l, f.a)}</p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
