/**
 * Everything the Bee chapter says, as data.
 *
 * To add a section, append an object to BEE_SLIDES: one object = one slide =
 * one screen of scroll. The layout, the scroll behaviour and the 3D bee do not
 * need to change. Fields, all optional except title:
 *
 *   id        stable slug, used for the section's element id (bee-slide-<n> if absent)
 *   eyebrow   small label above the title, e.g. the section of the talk
 *   title     the slide heading
 *   subtitle  a second line under the heading
 *   body      array of paragraphs
 *   points    array of { label, text }, rendered as a numbered list
 *   figure    { value, label } for one large statistic
 *   decor     which decorations sit behind this slide: 'flower', 'leaf', 'leaf1'
 *
 * No references are shown anywhere in this chapter, by request.
 */
export const BEE_SLIDES = [
  {
    id: 'rheumatology-and-mental-health',
    eyebrow: 'Psychology',
    title: 'Rheumatology and mental health',
    subtitle: 'Mental Health Disorders in Rheumatoid Arthritis',
    body: [
      'Depression and anxiety are common in people with rheumatoid arthritis (RA), and they affect and are affected by the disease.',
    ],
    decor: ['flower', 'leaf'],
  },
  {
    id: 'how-common-are-they-and-why',
    title: 'How common are they, and why?',
    points: [
      {
        label: 'Pain and disability',
        text: 'Chronic pain and loss of function make people with RA prone to depression.',
      },
      {
        label: 'Inflammation',
        text: 'Shared inflammatory processes and altered pain perception link affective distress with RA.',
      },
      {
        label: 'Treatment and cost',
        text: 'Medication side effects and economic strain add to the psychological burden.',
      },
    ],
    figure: {
      value: '16.8%',
      label: 'Pooled prevalence of major depressive disorder in RA (72 studies, 13,189 patients).',
    },
  },
  {
    id: 'why-it-matters-and-what-helps',
    title: 'Why it matters, and what helps',
    points: [
      {
        label: 'Worse outcomes',
        text: 'Affective distress in RA is linked to lower remission rates, greater disability and higher mortality.',
      },
      {
        label: 'Two-way link',
        text: 'Affective distress and RA are thought to influence each other over time.',
      },
      {
        label: 'Recognize and treat',
        text: 'Improved recognition and management of depression and anxiety may improve outcomes in RA.',
      },
    ],
    decor: ['leaf1'],
  },
];
