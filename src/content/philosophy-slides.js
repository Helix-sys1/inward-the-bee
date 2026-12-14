/**
 * Everything the Philosophy chapter says, as data.
 *
 * Same shape as the Bee chapter (see content/bee-slides.js): one object = one
 * slide = one screen of scroll, and the camera moves to its next position on
 * the same scroll step. To add a section, append an object to
 * PHILOSOPHY_SLIDES; the layout, the scroll behaviour and the 3D scene do not
 * need to change. Fields, all optional except title:
 *
 *   id        stable slug, used for the section's element id
 *   eyebrow   small label above the title, e.g. the movement of the argument
 *   title     the slide heading
 *   subtitle  a second line under the heading
 *   body      array of paragraphs
 *   points    array of { label, text }, rendered as a numbered list
 *   quote     { text, source } for one large pull quote
 *
 * No references are shown anywhere in this chapter, by request.
 */
export const PHILOSOPHY_SLIDES = [
  {
    id: 'who-is-the-patient',
    eyebrow: 'Philosophy',
    title: 'Who is the patient beyond the diagnosis?',
    subtitle: 'The case, the body, and the person',
    body: [
      'A diagnosis can describe what is happening in a body. It cannot describe the person it is happening to.',
    ],
  },
  {
    id: 'a-condition-not-a-person',
    eyebrow: 'One — the name of the condition',
    title: 'A diagnosis names a condition, not a person.',
    body: [
      'Every patient brings their own experience, emotions, values, beliefs and circumstances, and the same disease lands differently on each of them.',
    ],
  },
  {
    id: 'the-case-and-the-body',
    eyebrow: 'Two — the case and the body',
    title: 'The case is in the file. The disease is in the body.',
    body: [
      'A case is what a record can hold: findings, measurements, a name on a chart. A body is what the disease acts on: joints, tissue, inflammation.',
      'The patient is neither of those things. The patient is the one for whom all of it is happening.',
    ],
  },
  {
    id: 'dignity',
    eyebrow: 'Three — dignity',
    title: 'Medicine identifies the disease. Care sees the person.',
    body: [
      'Patients deserve respect, dignity and autonomy, and their preferences belong inside the plan, not outside it.',
    ],
  },
  {
    id: 'the-whole-person',
    eyebrow: 'Four — the whole person',
    title: 'Physical, psychological, social, cultural, spiritual.',
    body: [
      'In rheumatoid arthritis that means asking not only about pain and inflammation, but about independence, relationships, emotional wellbeing and quality of life.',
    ],
  },
  {
    id: 'existence-and-value',
    eyebrow: 'Five — existence and value',
    title: 'The person exists before the diagnosis, and outlives it.',
    quote: {
      text: 'A disease is what is treated. A life is what is cared for.',
    },
    body: [
      'The diagnosis never gave the person their value, and it cannot take it away.',
    ],
  },
];
