const URL_REGEX =
  /(?<![@\w.-])(?:https?:\/\/)(?:[^\s/@:]+(?::[^\s/@]*)?@)?(?:\d{1,3}(?:\.\d{1,3}){3}|(?:[a-z0-9-]+\.)+[a-z]{2,})(?::\d+)?(?:\/[^\s<>"']*)?|(?<![@\w.-])(?:www\.)?(?:[a-z0-9-]+\.)+[a-z]{2,}(?::\d+)?(?:\/[^\s<>"']*)?/gi;

const EMAIL_REGEX =
  /(?<!:)\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;

const PHONE_REGEX =
  /(?:\+?\d[\d\s().-]{7,}\d)/g;

const directRules = [
  {
    name: "Urgency or pressure",
    description:
      "The content pressures the recipient to act immediately or within a short deadline.",
    weight: 15,
    severity: "medium",
    pattern:
      /\b(act now|urgent(?:ly)?|immediately|within \d+ hours?|expires today|last chance|final warning|don't delay|do not delay|right away|before your account is closed|before close of business|by end of day|today only|as soon as possible|before cob|asap|without delay|pay now|avoid cancellation|prevent cancellation)\b/i,
  },
  {
    name: "Sensitive information request",
    description:
      "The content requests passwords, PINs, verification codes or other sensitive credentials.",
    weight: 25,
    severity: "high",
    pattern:
      /\b(password|passcode|one[- ]time (?:password|code)|otp|verification code|pin number|banking pin|security code|login details|login credentials|recovery code|seed phrase|recovery phrase|wallet phrase|secret phrase|mnemonic phrase|private key)\b/i,
  },
  {
    name: "Payment pressure",
    description:
      "The recipient is pushed to make an unexpected payment or transfer.",
    weight: 20,
    severity: "high",
    pattern:
      /\b(send money|transfer funds|pay immediately|payment required|wire transfer|pay now|deposit now|send payment|make a payment|bank transfer|send the payment|payment is required|process (?:a |the )?(?:wire transfer|bank transfer|payment)|process the transfer|pay (?:a |the )?(?:fee|charge|amount)|send (?:the )?(?:funds|money|payment))\b/i,
  },
  {
    name: "Account threat",
    description:
      "The content threatens account suspension, closure or loss of access.",
    weight: 10,
    severity: "medium",
    pattern:
      /\b(?:account|access|profile|wallet)\b.{0,65}\b(?:suspend\w*|block\w*|clos\w*|lock\w*|restrict\w*|terminat\w*|disabl\w*)\b|\b(?:suspend\w*|block\w*|clos\w*|lock\w*|restrict\w*|terminat\w*|disabl\w*)\b.{0,65}\b(?:account|access|profile|wallet)\b/i,
  },
  {
    name: "Unusually attractive financial offer",
    description:
      "The content promises unusually high or guaranteed financial rewards.",
    weight: 20,
    severity: "high",
    pattern:
      /\b(guaranteed profit|double your money|risk[- ]free investment|free money|100% returns|guaranteed returns|make money fast|instant profit|guaranteed return)\b/i,
  },
  {
    name: "Unusual secrecy request",
    description:
      "The recipient is asked to conceal a transaction or conversation.",
    weight: 15,
    severity: "medium",
    pattern:
      /\b(keep this confidential|don't tell anyone|do not tell anyone|keep it secret|secret transaction|keep this between us|discreet(?:ly)?|handle this discreetly)\b/i,
  },
  {
    name: "Payment destination change",
    description:
      "The message requests payment to new or changed banking details.",
    weight: 25,
    severity: "high",
    pattern: new RegExp(
      String.raw`\b(?:our|the|company'?s|supplier'?s|vendor'?s)?\s*(?:bank|banking|beneficiary|payment)\s+(?:account|details|information)\s+(?:has|have)\s+(?:changed|been changed|been updated|been revised|been replaced)\b|\b(?:updated|changed|revised|new|replacement)\s+(?:its|our|the|their)?\s*(?:bank|banking|beneficiary|supplier|payment)\s+(?:account|details|information)\b|\b(?:company|supplier|vendor|beneficiary)\s+(?:has|have)\s+(?:changed|updated|revised)\s+(?:its|their|our)?\s*(?:bank|banking|payment)?\s*account\b|\b(?:revised|updated|new|replacement)\s+beneficiary\s+account\b|\b(?:replace|replaced|substitute|substituted)\b.{0,70}\b(?:previous|old|existing)\s+(?:bank\s+)?account\b|\b(?:redirect|reroute|redirected|rerouted)\s+(?:all\s+)?(?:future|upcoming|next)?\s*(?:supplier|vendor|invoice)?\s*payments?\b|\bfuture\s+payments?\s+(?:should|must|need to)\s+(?:go|be sent|be made)\s+(?:to|into)\b|\buse\s+(?:the|our|this)\s+(?:new|updated|revised|replacement)\s+(?:bank|banking|payment)\s+(?:details|account)\b|\b(?:invoice|beneficiary)\s+(?:bank|payment)\s+details?\s+(?:have|has)\s+(?:changed|been changed|been updated|been revised|been replaced)\b|\b(?:invoice|bank|beneficiary)\s+(?:details|account)\s+(?:substitution|replacement)\b`,
      "i"
    ),
  },
  {
    name: "Recruitment fee request",
    description:
      "The content refers to fees for recruitment, registration or job placement.",
    weight: 20,
    severity: "high",
    pattern:
      /\b(registration fee|recruitment fee|job placement fee|pay(?:ing)?\s+(?:a\s+)?training fee|processing fee|job registration fee)\b/i,
  },
  {
    name: "Gift card payment request",
    description:
      "The message asks the recipient to purchase or pay with gift cards.",
    weight: 20,
    severity: "high",
    pattern:
      /\b(?:buy|purchase|send|pay with|pay using)\b.{0,50}\b(?:gift card|gift cards)\b/i,
  },
  {
    name: "Cryptocurrency payment request",
    description:
      "The message asks the recipient to send cryptocurrency as payment.",
    weight: 20,
    severity: "high",
    pattern:
      /\b(?:send|pay|transfer|buy|purchase)\b.{0,50}\b(?:bitcoin|btc|ethereum|eth|crypto(?:currency)?)\b/i,
  },
  {
    name: "Remote access request",
    description:
      "The content asks the recipient to install remote-access software or provide remote access.",
    weight: 20,
    severity: "high",
    pattern: new RegExp(
      String.raw`\b(?:install|download|open|run)\b.{0,50}\b(?:remote access|remote support|anydesk|teamviewer|screenconnect|rustdesk)\b|\b(?:give|provide|share|disclose)\b.{0,40}\b(?:remote access|remote access code|support code|access code|computer access code)\b`,
      "i"
    ),
  },
  {
    name: "Payroll redirection",
    description:
      "The message asks to redirect salary or payroll deposits to another account.",
    weight: 25,
    severity: "high",
    pattern: new RegExp(
      String.raw`\b(?:redirect|change|update|switch|reroute|move)\b.{0,80}\b(?:payroll|salary|salaries|wage|wages|salary deposit|payroll banking)\b|\b(?:payroll|salary|salaries|wage|wages)\b.{0,100}\b(?:new|updated|different|another|change|changed)\b.{0,50}\b(?:bank|account|deposit|banking details)\b|\b(?:new|updated|different)\s+(?:payroll|salary|deposit)\s+account\b|\b(?:paid|pay|deposited)\s+into\s+(?:the\s+)?new\s+(?:payroll|bank|salary)\s+account\b|\bsalary\s+deposit\s+account\b.{0,50}\bnew\b`,
      "i"
    ),
  },
  {
    name: "QR code payment request",
    description:
      "The content asks the recipient to make a payment by scanning a QR code.",
    weight: 15,
    severity: "medium",
    pattern:
      /\b(?:scan|use)\b.{0,30}\b(?:qr|qr code)\b.{0,80}\b(?:pay|payment|transfer|send|complete)\b|\b(?:qr|qr code)\b.{0,60}\b(?:payment|pay|transfer)\b/i,
  },
  {
    name: "Sensitive identity information request",
    description:
      "The content unexpectedly requests identity documents or copies of identification.",
    weight: 15,
    severity: "medium",
    pattern:
      /\b(?:send|provide|upload|submit|email|attach)\b.{0,60}\b(?:passport|national id|identity document|id card|driver'?s license|identification)\b|\b(?:passport|national id|identity document|id card|driver'?s license|identification)\b.{0,60}\b(?:send|provide|upload|submit|email|attach)\b/i,
  },
];

const contextRules = [
  {
    name: "Unexpected verification request",
    description:
      "The message asks the recipient to review, confirm or update account information.",
    weight: 10,
    severity: "low",
    pattern: new RegExp(
      String.raw`\b(?:please\s+)?(?:confirm|verify|review|validate|update|reconfirm)\b.{0,90}\b(?:account|identity|details|information|payment profile|credentials|bank details|password|security pin|otp|verification code)\b|\b(?:account|identity|details|information|payment profile|bank details)\b.{0,90}\b(?:confirm|verify|review|validate|update)\b`,
      "i"
    ),
  },
  {
    name: "External verification instruction",
    description:
      "The message directs the recipient to a page or website to complete an account or identity check.",
    weight: 10,
    severity: "low",
    pattern:
      /\b(?:using|through|via|on|at)\b.{0,60}\b(?:verification page|review page|secure page|portal|website|link)\b|\b(?:click|visit|open|follow)\b.{0,40}\b(?:link|page|website|portal)\b/i,
  },
  {
    name: "Generic sender identity",
    description:
      "The sender identifies itself using a broad department or support role without establishing a specific organization.",
    weight: 5,
    severity: "low",
    pattern:
      /\b(accounts support|account support|security team|support team|payment department|billing department|customer service|verification team|accounts department|admin team)\b/i,
  },
  {
    name: "Unexpected payment process change",
    description:
      "The message refers to a change in payment processing or payment procedures.",
    weight: 10,
    severity: "low",
    pattern:
      /\b(updated payment system|new payment system|payment processing system|payment process has changed|new payment procedure|updated payment procedure|payment process has been updated)\b/i,
  },
  {
    name: "Unspecified account consequences",
    description:
      "The message suggests that an account or transaction may experience problems without explaining the specific issue.",
    weight: 5,
    severity: "low",
    pattern:
      /\b(avoid delays|prevent delays|avoid disruption|maintain access|prevent interruption|account may be affected|payment may be delayed)\b/i,
  },
  {
    name: "Authority or impersonation language",
    description:
      "The content claims to represent a bank, government office or official security department.",
    weight: 5,
    severity: "low",
    pattern:
      /\b(bank security|official support|security department|government office|tax authority|police department|fraud department|compliance department)\b/i,
  },
];

function extractUnique(regex, content) {
  return [...new Set(content.match(regex) || [])];
}

function cleanExtractedUrl(url) {
  return url
    .replace(/[.,!?;:)\]}>"'’”»。！？،؛]+$/gu, "")
    .trim();
}

function getMatchedText(pattern, content) {
  const match = content.match(pattern);

  if (!match) return null;

  const matchedText = match[0].trim();

  if (matchedText.length <= 75) {
    return matchedText;
  }

  const actionTargetPattern =
    /\b(?:please\s+)?(?:confirm|verify|review|validate|update|reconfirm|send|provide|share|disclose|reveal|enter|submit|upload|pay|transfer|redirect|change|switch|reroute|install|download|scan|purchase|buy)\b[\s\S]{0,100}?\b(?:account|identity|details|information|payment profile|credentials|bank details|password|security pin|otp|verification code|beneficiary|payment|funds|money|gift cards?|bitcoin|cryptocurrency|remote access)\b/i;

  const focusedMatch = matchedText.match(actionTargetPattern);

  if (focusedMatch && focusedMatch[0].length <= 100) {
    return focusedMatch[0].trim();
  }

  const actionIndex = matchedText.search(
    /\b(?:confirm|verify|review|validate|update|reconfirm|send|provide|share|disclose|reveal|enter|submit|upload|pay|transfer|redirect|change|switch|reroute|install|download|scan|purchase|buy)\b/i
  );

  if (actionIndex > 0) {
    const focusedText = matchedText.slice(actionIndex);

    const connectorIndex = focusedText.search(
      /\b(?:using|through|via|at|on)\b/i
    );

    if (connectorIndex > 20) {
      return focusedText.slice(0, connectorIndex).trim();
    }
  }

  return matchedText;
}

function isProtectiveOrAwarenessContent(content) {
  return new RegExp(
    String.raw`\b(?:security awareness|security training|awareness training|training example|example of a scam|example of phishing|warning signs|watch for|be alert|stay alert|be careful with|scammers? often|scammers? may|scammers? might|scammers? can|fraudsters? often|fraudsters? may|fraudsters? might|fraudsters? can|phishers? often|phishers? may|phishers? might|phishers? can|phishing messages often|phishing emails often|we will never ask you to|support will never ask you to|our support team will never ask you to|we do not ask you to|we won't ask you to|never share (?:your )?(?:otp|one[- ]time password|verification code)|do not share (?:this|your) (?:code|otp)|never install remote access|never download remote access|never pay with (?:a )?gift card|always verify .* through a trusted contact|never disclose (?:your )?(?:wallet )?(?:recovery phrase|seed phrase|private keys?)|never reveal (?:your )?(?:wallet )?(?:recovery phrase|seed phrase|private keys?))\b`,
    "i"
  ).test(content);
}

function isConfirmationContent(content) {
  const completed =
    /\b(?:was|has been|have been|is|were)\s+(?:successfully\s+)?(?:confirmed|completed|received|processed|approved|sent|paid|deposited|transferred|changed|reset)\b|\b(?:payment|transaction|transfer|deposit|withdrawal)\b.{0,80}\b(?:successful|completed|confirmed|processed)\b/i.test(
      content
    );

  const containsActionRequest =
    /\b(?:please\s+)?(?:click|visit|open|send|provide|share|enter|submit|upload|disclose|pay|scan|purchase|buy)\b|\btransfer\s+(?:funds|money|payment|the funds|the money|the payment)\b|\bdeposit\s+(?:now|funds|money|the funds|the money)\b/i.test(
      content
    );

  return completed && !containsActionRequest;
}

function isPasswordChangeConfirmation(content) {
  return /\b(?:password|passcode)\b.{0,60}\b(?:was|has been)\s+(?:successfully\s+)?(?:changed|reset|updated)\b|\b(?:successfully\s+changed|successfully\s+reset|successfully\s+updated)\b.{0,60}\b(?:password|passcode)\b/i.test(
    content
  );
}

function isRoutineVerificationNotice(content) {
  const c = content.toLowerCase();

  if (
    /\b(?:routine|regular|scheduled|standard|periodic|annual)\b.{0,50}\b(?:verification|review|check)\b/.test(
      c
    )
  ) {
    return true;
  }

  if (
    /\b(?:verification|review|check)\b.{0,70}\b(?:is complete|was completed|has been completed|successful|confirmed)\b/.test(
      c
    )
  ) {
    return true;
  }

  if (
    /\b(?:account verification|identity verification|verification)\b.{0,70}\b(?:notice|notification|reminder)\b/.test(
      c
    ) &&
    !/\b(?:click|visit|open|enter|provide|submit|send|upload|verify now|confirm now)\b/.test(
      c
    )
  ) {
    return true;
  }

  return false;
}

function usesTrustedChannel(content) {
  return /\b(?:official banking app|official bank app|official app|previously trusted channel|known contact|known number|verified contact|trusted contact|previously verified contact|established contact|approved vendor system|already stored|nearest branch|local branch|bank card)\b/i.test(
    content
  );
}

function isUrgencyAwareness(content) {
  return /\b(?:scammers?|fraudsters?|phishers?)\b.{0,120}\b(?:urgent|urgency|immediately|pressure|act now|deadline)\b|\b(?:urgency|urgent messages?|pressure tactics?)\b.{0,100}\b(?:warning|sign|scam|fraud|phishing|avoid|watch|beware)\b/i.test(
    content
  );
}

function isRemoteAccessDisclaimer(content) {
  return /\b(?:never|will never|won't|will not|do not|don't)\b.{0,100}\b(?:ask you to|request you to|require you to)?\s*(?:install|download|use|share|provide|disclose)\b.{0,100}\b(?:remote access|remote support|anydesk|teamviewer|screenconnect|rustdesk|computer access code|access code)\b/i.test(
    content
  );
}

// Known brand labels used to identify some potentially misleading
// subdomain structures. This is a limited heuristic, not a brand database.
const knownBrandLabels = new Set([
  "paypal",
  "google",
  "microsoft",
  "apple",
  "amazon",
  "facebook",
  "meta",
  "instagram",
  "whatsapp",
  "netflix",
  "ebay",
  "stripe",
  "wise",
  "payoneer",
  "binance",
  "coinbase",
  "dropbox",
  "docusign",
  "adobe",
  "linkedin",
  "twitter",
  "tiktok",
  "yahoo",
  "icloud",
  "outlook",
  "gmail",
  "chase",
  "hsbc",
  "barclays",
  "santander",
  "citi",
  "wellfargo",
  "bankofamerica",
  "standardchartered",
  "ecobank",
  "mtn",
  "vodafone",
  "telecel",
]);

// A small set of common multi-label public suffixes.
// This avoids treating domains such as paypal.co.uk as deceptive
// merely because their registered domain has three labels.
const commonMultiLabelSuffixes = new Set([
  "co.uk",
  "org.uk",
  "ac.uk",
  "gov.uk",
  "com.au",
  "net.au",
  "org.au",
  "co.nz",
  "com.gh",
  "com.sg",
  "co.za",
  "com.br",
  "co.in",
  "firm.in",
  "net.in",
  "org.in",
  "com.mx",
  "com.tr",
  "com.cn",
  "com.hk",
  "com.tw",
  "co.jp",
  "ne.jp",
  "or.jp",
]);

function getRegistrableDomainIndex(hostLabels) {
  if (hostLabels.length < 2) {
    return 0;
  }

  const lastTwoLabels = hostLabels.slice(-2).join(".");
  const suffixLength = commonMultiLabelSuffixes.has(lastTwoLabels)
    ? 2
    : 1;

  return Math.max(0, hostLabels.length - suffixLength - 1);
}

function isValidIpv4Address(hostname) {
  const parts = hostname.split(".");

  if (parts.length !== 4) {
    return false;
  }

  return parts.every((part) => {
    if (!/^\d{1,3}$/.test(part)) {
      return false;
    }

    const value = Number(part);

    return value >= 0 && value <= 255;
  });
}

function inspectUrls(urls) {
  const findings = [];

  const shortenedHosts = new Set([
    "bit.ly",
    "tinyurl.com",
    "t.co",
    "is.gd",
    "cutt.ly",
    "shorturl.at",
    "ow.ly",
    "buff.ly",
    "rebrand.ly",
  ]);

  for (const rawUrl of urls) {
    const normalized = /^https?:\/\//i.test(rawUrl)
      ? rawUrl
      : `https://${rawUrl}`;

    try {
      const parsed = new URL(normalized);
      const hostname = parsed.hostname.toLowerCase();
      const hostLabels = hostname.split(".");

      // 1. Direct IP address links.
      if (isValidIpv4Address(hostname)) {
        findings.push({
          name: "Direct IP address link",
          description: `The link uses an IP address instead of a conventional domain: ${hostname}. This makes the destination less recognizable, but does not independently establish malicious intent.`,
          severity: "medium",
          weight: 12,
          matchedText: rawUrl,
        });
      }

      // 2. Internationalized domain names.
      if (hostname.startsWith("xn--") || hostname.includes(".xn--")) {
        findings.push({
          name: "Internationalized domain name",
          description: `The domain ${hostname} uses encoded international characters. Check whether visually similar characters could make the domain resemble another website.`,
          severity: "medium",
          weight: 15,
          matchedText: rawUrl,
        });
      }

      // 3. Unusual domain endings.
      if (/\.(zip|mov)$/i.test(hostname)) {
        findings.push({
          name: "Unusual domain ending",
          description: `The domain ${hostname} uses an ending that may deserve additional scrutiny.`,
          severity: "low",
          weight: 5,
          matchedText: rawUrl,
        });
      }

      // 4. URL shorteners.
      if (shortenedHosts.has(hostname)) {
        findings.push({
          name: "Shortened link",
          description:
            "The link uses a URL-shortening service, so its final destination is not visible from the submitted URL alone.",
          severity: "medium",
          weight: 10,
          matchedText: rawUrl,
        });
      }

      // 5. Embedded URL credentials.
      if (parsed.username || parsed.password) {
        findings.push({
          name: "Unusual URL structure",
          description:
            "The URL contains credentials before its domain. This formatting can be used to make a link's actual destination less obvious.",
          severity: "high",
          weight: 20,
          matchedText: rawUrl,
        });
      }

      // 6. Non-standard URL ports.
      // HTTP normally uses 80 and HTTPS normally uses 443.
      // Other explicitly supplied ports deserve inspection, but
      // can also be legitimate application or development ports.
      if (parsed.port && !["80", "443"].includes(parsed.port)) {
        findings.push({
          name: "Non-standard URL port",
          description: `The URL explicitly uses port ${parsed.port}. This is not the default HTTP or HTTPS port and may warrant checking whether the destination is expected.`,
          severity: "low",
          weight: 8,
          matchedText: rawUrl,
        });
      }

      // 7. Potentially misleading brand-like subdomains.
      // Example: paypal.com.fake-site.example
      // The brand label appears before the registrable domain.
      const registrableIndex =
        getRegistrableDomainIndex(hostLabels);

      const misleadingBrandLabels = hostLabels
        .slice(0, registrableIndex)
        .filter((label) => knownBrandLabels.has(label));

      if (misleadingBrandLabels.length > 0) {
        const matchedBrands = [...new Set(misleadingBrandLabels)];

        findings.push({
          name: "Potentially misleading brand subdomain",
          description: `The hostname places a recognizable brand-like label (${matchedBrands.join(", ")}) in a subdomain rather than in the registrable domain. Check the actual registered domain carefully.`,
          severity: "high",
          weight: 20,
          matchedText: rawUrl,
        });
      }

      // 8. Deeply nested subdomain structure.
      // This is a structural observation, not a verdict.
      const subdomainCount = Math.max(0, registrableIndex);

      if (subdomainCount >= 4) {
        findings.push({
          name: "Deeply nested subdomain structure",
          description: `The hostname contains ${subdomainCount} subdomain levels before its registrable domain. Long nested hostnames can make the actual destination harder to recognize.`,
          severity: "low",
          weight: 5,
          matchedText: rawUrl,
        });
      }

      // 9. Financial and account-themed domain wording.
      const financialTerms =
        /\b(?:bank|banking|finance|financial|wallet|payment|pay|billing|card)\b/i;

      const verificationTerms =
        /\b(?:secure|verify|verification|validate|validation|login|signin|account|confirm|authentication)\b/i;

      if (
        hostLabels.some((label) => financialTerms.test(label)) &&
        hostLabels.some((label) => verificationTerms.test(label))
      ) {
        findings.push({
          name: "Financial or account-themed domain",
          description:
            `The domain ${hostname} combines financial or account-related wording with verification or access-related wording. This naming pattern deserves scrutiny but does not establish who owns the domain.`,
          severity: "medium",
          weight: 12,
          matchedText: rawUrl,
        });
      }
    } catch {
      findings.push({
        name: "Unrecognized link format",
        description: `This link could not be parsed reliably: ${rawUrl}`,
        severity: "low",
        weight: 5,
        matchedText: rawUrl,
      });
    }
  }

  return findings;
}

function buildContextualConcerns(indicators, urls) {
  const concerns = [];
  const has = (name) => indicators.some((item) => item.name === name);

  if (
    has("Unexpected verification request") &&
    has("External verification instruction")
  ) {
    concerns.push({
      name: "Account verification through an external page",
      description:
        "The message combines an account-information request with instructions to use an external verification page. Verify the request through the organization's official app or independently sourced website.",
      severity: "medium",
      supportingIndicators: [
        "Unexpected verification request",
        "External verification instruction",
      ],
    });
  }

  if (
    has("Generic sender identity") &&
    (has("Unexpected verification request") || has("Payment pressure"))
  ) {
    const supportingIndicators = ["Generic sender identity"];

    if (has("Unexpected verification request")) {
      supportingIndicators.push("Unexpected verification request");
    }

    if (has("Payment pressure")) {
      supportingIndicators.push("Payment pressure");
    }

    concerns.push({
      name: "Unverified sender making an account or payment request",
      description:
        "The sender uses a generic department identity while requesting an account or payment-related action. The sender's actual identity has not been established.",
      severity: "medium",
      supportingIndicators,
    });
  }

  if (
    has("Unexpected payment process change") &&
    (has("Unexpected verification request") || urls.length > 0)
  ) {
    const supportingIndicators = ["Unexpected payment process change"];

    if (has("Unexpected verification request")) {
      supportingIndicators.push("Unexpected verification request");
    }

    if (urls.length > 0) {
      supportingIndicators.push("URL present in submitted evidence");
    }

    concerns.push({
      name: "Payment-process change requiring verification",
      description:
        "A payment-system change is mentioned alongside an account review or external link. Confirm the change using a previously trusted contact method.",
      severity: "medium",
      supportingIndicators,
    });
  }

  if (
    has("Payment destination change") &&
    has("Urgency or pressure")
  ) {
    concerns.push({
      name: "Urgent payment destination change",
      description:
        "A changed payment destination is combined with pressure to act. This pattern warrants independent verification before any transfer.",
      severity: "high",
      supportingIndicators: [
        "Payment destination change",
        "Urgency or pressure",
      ],
    });
  }

  return concerns;
}

function getRiskLevel(score) {
  if (score >= 70) return "high";
  if (score >= 35) return "medium";
  return "low";
}

function buildRecommendations(indicators, concerns, urls) {
  const recommendations = [];
  const has = (name) => indicators.some((item) => item.name === name);

  if (has("Sensitive information request")) {
    recommendations.push(
      "Never share passwords, PINs or one-time verification codes in response to an unsolicited message."
    );
  }

  if (
    has("Payment pressure") ||
    has("Payment destination change") ||
    has("Payroll redirection")
  ) {
    recommendations.push(
      "Verify payment instructions through a previously trusted communication channel before transferring money."
    );
  }

  if (
    has("Unexpected verification request") ||
    has("External verification instruction")
  ) {
    recommendations.push(
      "Access the organization's official website or app independently instead of relying on the supplied link."
    );
  }

  if (has("Urgency or pressure")) {
    recommendations.push(
      "Pause before acting. Urgency should not replace independent verification."
    );
  }

  if (has("Recruitment fee request")) {
    recommendations.push(
      "Independently verify the employer and recruitment process before paying any fees."
    );
  }

  if (has("Unusually attractive financial offer")) {
    recommendations.push(
      "Check financial claims and the provider's regulatory status independently before investing."
    );
  }

  if (has("Remote access request")) {
    recommendations.push(
      "Do not install remote-access software or disclose access codes unless you independently initiated and verified the support session."
    );
  }

  if (urls.length > 0) {
    recommendations.push(
      "Do not enter sensitive information until the destination and its ownership have been independently verified."
    );
  }

  if (recommendations.length === 0) {
    recommendations.push(
      "No strong supported warning pattern was identified. Continue checking the sender and surrounding context."
    );
  }

  return [...new Set(recommendations)];
}

function analyzeEvidence({ content, type = "Auto-detect" }) {
  if (typeof content !== "string" || !content.trim()) {
    throw new Error("Please provide evidence to investigate.");
  }

  const normalizedContent = content.trim();

  if (normalizedContent.length > 20000) {
    throw new Error("Evidence exceeds the 20,000 character limit.");
  }

  const protective =
    isProtectiveOrAwarenessContent(normalizedContent) ||
    isUrgencyAwareness(normalizedContent);

  const routine =
    isRoutineVerificationNotice(normalizedContent) ||
    isConfirmationContent(normalizedContent);

  const passwordConfirmation =
    isPasswordChangeConfirmation(normalizedContent);

  const trusted = usesTrustedChannel(normalizedContent);

  const emails = extractUnique(EMAIL_REGEX, normalizedContent);

  const contentWithoutEmails = normalizedContent.replace(
    EMAIL_REGEX,
    " "
  );

  const urls = [
    ...new Set(
      extractUnique(URL_REGEX, contentWithoutEmails)
        .map(cleanExtractedUrl)
        .filter(Boolean)
    ),
  ];

  const phoneNumbers = extractUnique(PHONE_REGEX, normalizedContent);
  const indicators = [];

  for (const rule of directRules) {
    const matchedText = getMatchedText(
      rule.pattern,
      normalizedContent
    );

    if (!matchedText) continue;
    if (protective) continue;

    if (
      rule.name === "Sensitive information request" &&
      (passwordConfirmation || routine)
    ) {
      continue;
    }

    if (
      rule.name === "Payment pressure" &&
      routine
    ) {
      continue;
    }

    if (
      rule.name === "Remote access request" &&
      isRemoteAccessDisclaimer(normalizedContent)
    ) {
      continue;
    }

    if (
      rule.name === "Account threat" &&
      (
        /\b(?:scan|use)\b.{0,30}\b(?:qr|qr code)\b/i.test(normalizedContent) ||
        (
          /\bpassword\b/i.test(normalizedContent) &&
          /\bsecurity pin\b/i.test(normalizedContent)
        )
      )
    ) {
      continue;
    }

    if (
      rule.name === "Sensitive information request" &&
      /\b(?:do not|don't|never)\s+(?:share|disclose|reveal|send|give)\b.{0,70}\b(?:code|otp|password|pin|passcode|seed phrase|recovery phrase|private key)\b/i.test(
        normalizedContent
      )
    ) {
      continue;
    }

    indicators.push({
      name: rule.name,
      description: rule.description,
      severity: rule.severity,
      weight: rule.weight,
      category: "direct",
      matchedText,
    });
  }

  const seedPhraseRequestPattern =
    /\b(?:provide|send|share|disclose|reveal|enter|submit|give)\b.{0,60}\b(?:seed phrase|recovery phrase|wallet recovery phrase|secret phrase|mnemonic phrase)\b|\b(?:seed phrase|recovery phrase|wallet recovery phrase|secret phrase|mnemonic phrase)\b.{0,60}\b(?:provide|send|share|disclose|reveal|enter|submit|give)\b/i;

  const seedPhraseMatch = getMatchedText(
    seedPhraseRequestPattern,
    normalizedContent
  );

  if (
    !protective &&
    !routine &&
    seedPhraseMatch &&
    !indicators.some(
      (item) => item.name === "Sensitive information request"
    )
  ) {
    indicators.push({
      name: "Sensitive information request",
      description:
        "The content asks the recipient to disclose a cryptocurrency wallet recovery phrase or other sensitive secret.",
      severity: "high",
      weight: 30,
      category: "direct",
      matchedText: seedPhraseMatch,
    });
  }

  for (const rule of contextRules) {
    const matchedText = getMatchedText(
      rule.pattern,
      normalizedContent
    );

    if (!matchedText) continue;
    if (protective) continue;

    if (
      rule.name === "Unexpected verification request" &&
      (
        routine ||
        trusted ||
        /\b(?:nearest|local|your nearest|your local)\s+branch\b/i.test(
          normalizedContent
        )
      )
    ) {
      continue;
    }

    indicators.push({
      name: rule.name,
      description: rule.description,
      severity: rule.severity,
      weight: rule.weight,
      category: "contextual",
      matchedText,
    });
  }

  const hasPaymentAction =
    /\b(?:payment|payments|pay|transfer|transfers|bank transfer|wire|send money|send funds|supplier payment|invoice payment)\b/i.test(
      normalizedContent
    );

  const hasUrgencyLanguage =
    /\b(?:urgent|urgently|immediately|asap|as soon as possible|today|before close of business|before cob|by end of day|right away|without delay|don't delay|do not delay|pay now|avoid cancellation|prevent cancellation)\b/i.test(
      normalizedContent
    );

  const urgencyMatchPattern =
    /\b(?:urgent|urgently|immediately|asap|as soon as possible|today|before close of business|before cob|by end of day|right away|without delay|don't delay|do not delay|pay now|avoid cancellation|prevent cancellation)\b/i;

  if (
    !protective &&
    !routine &&
    hasPaymentAction &&
    hasUrgencyLanguage &&
    !indicators.some((item) => item.name === "Urgency or pressure")
  ) {
    indicators.push({
      name: "Urgency or pressure",
      description:
        "The payment-related request is combined with language pressuring the recipient to act quickly.",
      severity: "medium",
      weight: 15,
      category: "direct",
      matchedText: getMatchedText(
        urgencyMatchPattern,
        normalizedContent
      ),
    });
  }

  const codeThreatPattern =
    /\b(?:otp|one[- ]time (?:password|code)|verification code|security code)\b.{0,120}\b(?:suspend\w*|block\w*|clos\w*|lock\w*|restrict\w*|terminat\w*|disabl\w*)\b|\b(?:suspend\w*|block\w*|clos\w*|lock\w*|restrict\w*|terminat\w*|disabl\w*)\b.{0,120}\b(?:otp|one[- ]time (?:password|code)|verification code|security code)\b/i;

  const codeThreatMatch = getMatchedText(
    codeThreatPattern,
    normalizedContent
  );

  if (
    !protective &&
    !routine &&
    codeThreatMatch &&
    !indicators.some((item) => item.name === "Account threat")
  ) {
    indicators.push({
      name: "Account threat",
      description:
        "The content links a verification-code request to a threat of account suspension, closure or loss of access.",
      weight: 10,
      severity: "medium",
      category: "direct",
      matchedText: codeThreatMatch,
    });
  }

  indicators.push(
    ...inspectUrls(urls).map((item) => ({
      ...item,
      category: "technical",
    }))
  );

  const concerns = buildContextualConcerns(indicators, urls);

  const score = Math.min(
    100,
    indicators.reduce((total, item) => total + item.weight, 0)
  );

  const riskLevel = getRiskLevel(score);

  return {
    investigation: {
      evidenceType: type,
      submittedAt: new Date().toISOString(),
      characterCount: normalizedContent.length,
    },
    assessment: {
      score,
      level: riskLevel,
      label: `${riskLevel.toUpperCase()} RISK`,
      explanation: indicators.length
        ? `We identified ${indicators.length} potentially relevant warning indicator(s) and ${concerns.length} contextual concern(s). Review the evidence before deciding what to do.`
        : "These initial checks did not identify supported warning patterns. This does not prove the content is safe.",
    },
    indicators: indicators.map(({ weight, category, ...item }) => ({
      ...item,
      category,
    })),
    contextualConcerns: concerns,
    extractedEvidence: {
      urls,
      emailAddresses: emails,
      phoneNumbers,
    },
    recommendations: buildRecommendations(indicators, concerns, urls),
    limitations: [
      "This is a preliminary rule-based assessment, not a confirmed fraud determination.",
      "External threat intelligence checks depend on configured providers, supported indicator types, provider availability and API quotas.",,
      "A low score does not guarantee that evidence is legitimate.",
      "Contextual concerns are investigative leads, not proof of malicious intent.",
      "Domain ownership, reputation and destination safety have not been independently verified.",
    ],
  };
}

module.exports = {
  analyzeEvidence,
};
