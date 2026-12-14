/**
 * Everything the Philosophy chapter says, as data.
 *
 * Same shape as the Bee chapter (see content/bee-slides.js): one object = one
 * slide = one screen of scroll, and the camera moves with the same scroll. To
 * add a section, append an object to PHILOSOPHY_SLIDES; the layout, the scroll
 * behaviour and the 3D scene do not need to change. Fields, all optional
 * except title:
 *
 *   id        stable slug, used for the section's element id
 *   eyebrow   small label above the title
 *   title     the slide heading
 *   subtitle  a second line under the heading
 *   body      array of paragraphs
 *   points    array of bullets: a plain string, or { label, text }
 *   after     one paragraph placed after the bullets
 *   source    the source line shown in small type at the bottom of the slide
 *   references  the full reference list for that slide, kept in the data only
 *
 * The words are Housam's own, from the project brief, verbatim. Do not
 * paraphrase them.
 */

export const PHILOSOPHY_SLIDES = [
  {
    id: 'who-is-the-patient',
    eyebrow: 'Philosophy',
    title: 'Who is the Patient beyond the diagnosis?',
    points: [
      "A diagnosis describes a medical condition, not the entirety of a person's identity",
      'Every patient has individual experiences, emotions, values, beliefs and personal circumstances.',
      'The same disease can affect different people in different ways.',
      'Understanding patients requires looking beyond physical symptoms.',
    ],
    source: 'Source: Cassell, E. J. (1982)',
    references: ['Cassell 1982'],
  },
  {
    id: 'human-dignity',
    eyebrow: 'Human dignity',
    title: 'Human Dignity: Seeing a Person, Not Just a Medical Case',
    points: [
      'Medical diagnosis focuses on identifying disease.',
      'Human-centred care recognizes individuality.',
      'Patients deserve dignity, respect and autonomy.',
      'Medical treatment should consider patient preferences and experiences.',
    ],
    source: 'Source: World Medical Association (2017).',
    references: ['WMA 2017'],
  },
  {
    id: 'holistic-care',
    eyebrow: 'Holistic care',
    title: 'Holistic Care: Understanding the Human Being as a Whole',
    body: [
      'Holistic care recognizes the patient as a whole person through its five dimensions:',
    ],
    points: [
      { label: 'Physical', text: 'Pain, inflammation and mobility.' },
      { label: 'Psychological', text: 'Anxiety, stress and emotional wellbeing.' },
      { label: 'Social', text: 'Family, relationships and participation in daily life.' },
      { label: 'Cultural', text: 'Personal beliefs, values and circumstances.' },
      { label: 'Personal values and identity', text: 'Individual priorities, goals, preferences and sense of self.' },
    ],
    after:
      "Application to Rheumatoid Arthritis: healthcare should consider not only the physical symptoms of RA, but also how the condition affects the patient's independence, relationships, emotional wellbeing and quality of life.",
    references: ['WHO 2016'],
  },
];
