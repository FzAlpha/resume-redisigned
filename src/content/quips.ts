// The few playful lines left on the site: the hero greeting, the contact line, the footer, toasts, the 404 and ⌘K.

export const quips = {
  hero: 'Hello, World — but make it personal.',
  contact: {
    heading: { lead: "Let's build", emphasis: 'something.' },
    line: "I'll bring the pointers, you bring the problem.",
  },
  toast: {
    copied: 'Copied. Ctrl+C never felt so good.',
    sent: 'Opening your mail app — hit send and you’re in my queue. No race conditions, promise.',
  },
  footer: 'Compiled with -O3 and a lot of chai.',
  notFound: 'This pointer is dangling. Let me take you home.',
} as const;
