/**
 * Everything the Medicine chapter says, as data.
 *
 * Same shape as the Bee and Philosophy chapters (see content/bee-slides.js and
 * content/philosophy-slides.js): one object = one stop point on the scroll, and
 * the camera inside the joint settles on that stop while the slide is on
 * screen. To add a stop point, append an object to MED_SLIDES; the layout, the
 * scroll behaviour and the 3D scene do not need to change. Fields, all
 * optional:
 *
 *   id        stable slug, used for the section's element id
 *   hold      which beat of the joint sequence this stop holds, 0..7
 *   flare     keep the inflammation pulsing at this stop
 *   eyebrow   small label above the title
 *   title     the slide heading
 *   subtitle  a second line under the heading
 *   body      array of paragraphs
 *   terms     array of terms, shown as small chips
 *   points    array of bullets: a plain string, or { label, text }
 *   after     one paragraph placed after the bullets
 *   refs      the slide's own reference(s), in small type under the copy
 *   source    a source line in small type at the bottom of the slide
 *   references  the full reference list for that slide, kept in the data only
 *
 * The first eight stop points are the joint sequence with no words: the
 * opening shot, then one stop per beat, in the order Housam's reference
 * animation runs them. The three after them are his medical slides, verbatim.
 * Do not rewrite, shorten or paraphrase them.
 */

/**
 * Which references are shown. The small line under each of his slides (and the
 * same line in the journey copy) is on; the four-entry list that used to close
 * the chapter is off, and the full entries stay in the data below.
 */
export const SHOW_SLIDE_REFERENCES = true;
export const SHOW_REFERENCE_LIST = false;

export const MED_SLIDES = [
  /* The sequence. One line per stop, read aloud while the camera moves: his
     words, kept short, not added to. */
  { id: 'inside-the-joint', hold: 0, narration: 'Out of the DNA, into the joint.' },
  { id: 'autoantibodies', hold: 1, narration: 'The antibodies are here before the first symptom.' },
  { id: 'synovial-inflammation', hold: 2, narration: 'The lining fills with immune cells. Warm, swollen, painful.' },
  { id: 'cytokines', hold: 3, narration: 'TNF, IL-1, IL-6. The signals we now block.' },
  { id: 'synovial-hyperplasia', hold: 4, narration: 'The lining grows into a mass, with nowhere to go but across the cartilage.' },
  { id: 'cartilage-degradation', hold: 5, narration: 'MMPs eat the cartilage from the edge inward. It does not come back.' },
  { id: 'bone-erosion', hold: 6, narration: 'RANKL wakes the osteoclasts. They cut into bone.' },
  {
    id: 'joint-space-narrowing',
    hold: 7,
    narration: 'The space closes.',
    closing: 'That is the disease. Now, who has it.',
  },

  /* The medical side. */
  {
    id: 'the-words-are-part-of-the-treatment',
    hold: 7,
    title: 'The words are part of the treatment',
    refs: [
      'Zangi HA, Ndosi M, Adams J, et al. EULAR recommendations for patient education for people with inflammatory arthritis. Ann Rheum Dis. 2015;74(6):954-962.',
    ],
    body: [
      'Rheumatoid arthritis is not wear and tear. The immune system attacks the joints, and it does not switch itself off. It lasts for years, and the medicine is taken at home, not in the clinic. Methotrexate is usually the first one, and the aim is remission.',
      'So the plan travels home with the patient. It only works as far as they understand it.',
      'That is why EULAR puts patient education inside routine care. The explanation is not the wrapper around the treatment. It is part of it. And it is where fear is either calmed or confirmed, and where a diagnosis meets a person, not a case.',
    ],
  },
  {
    id: 'two-people-two-pictures',
    hold: 7,
    title: 'Two people, two pictures of the same disease',
    refs: [
      'Studenic P, Radner H, Smolen JS, Aletaha D. Discrepancies between patients and physicians in their perceptions of rheumatoid arthritis disease activity. Arthritis Rheum. 2012;64(9):2814-2823.',
    ],
    body: [
      'Ask the patient how bad today is, and ask the doctor. The answers often disagree. The patient counts pain. The doctor counts swollen joints. Both are true.',
      'But if I only talk about the swelling, and never ask about the pain, the patient learns that what they feel is not the disease. They are not being difficult. They are being told, quietly, that their experience is not the point.',
      'So explaining the plan means showing both pictures, and saying what each one measures. On the psychology side, that picture is where anxiety lives. In philosophy, it is the difference between the disease and the suffering.',
    ],
  },
  {
    id: 'understanding-is-not-agreeing',
    hold: 7,
    flare: true,
    title: 'Understanding is not the same as agreeing',
    refs: [
      'Hope HF, Hyrich KL, Anderson J, et al. The predictors of and reasons for non-adherence in an observational cohort of patients with rheumatoid arthritis commencing methotrexate. Rheumatology (Oxford). 2020;59(1):213-223.',
      'Pasma A, Schenk CV, Timman R, et al. Non-adherence to disease-modifying antirheumatic drugs is associated with higher disease activity in early arthritis patients in the first year of the disease. Arthritis Res Ther. 2015;17:281.',
    ],
    body: [
      'A patient can understand the plan and still not take it. One in four missed a week in the first six months, and most of those weeks were missed on purpose. Not forgetting. What drove them was worry about the medicine, not ignorance of it.',
      'And the disease notices. Those missed weeks came back as higher disease activity.',
      'So at every visit, ask what the patient thinks the medicine does, and what worries them about it. The second question is also how you find anxiety. And it is how the patient is treated as a person, not a case.',
    ],
    final: true,
  },
];

/**
 * The hand-off to the next speaker, rendered in small type at the end of the
 * chapter.
 */
export const MED_TRANSITION = 'Now Dr Ahmed takes the psychological side.';

/**
 * The credit for the anatomy model the chapter's joint is built from. Its
 * licence (CC BY-SA 2.1 Japan) requires the attribution to travel with the
 * model, so it is rendered in small type at the very end of the chapter, and
 * it also names the changes made for this page.
 */
export const MED_MODEL_CREDIT =
  'Knee model: BodyParts3D (FMA24474 femur, FMA24477 tibia, FMA24480 fibula, FMA24486 patella), © The Database Center for Life Science (DBCLS), CC BY-SA 2.1 Japan, via the right-knee mesh adaptation by Ronald Barreto (drronaldbarreto.com/knee-assets). Changes on this page: materials replaced, kneecap and ligaments removed from the view, joint space opened for the sequence. This adaptation is shared under CC BY-SA 2.1 Japan.';

/**
 * The chapter's references, rendered as one small block at the very end, after
 * the hand-off line. Checked by Housam against PubMed and the DOI on 14
 * December 2026.
 */
export const MED_REFERENCES = [
  'Zangi HA, Ndosi M, Adams J, et al. EULAR recommendations for patient education for people with inflammatory arthritis. Annals of the Rheumatic Diseases. 2015;74(6):954-962. doi:10.1136/annrheumdis-2014-206807. PMID 25735643.',
  'Studenic P, Radner H, Smolen JS, Aletaha D. Discrepancies between patients and physicians in their perceptions of rheumatoid arthritis disease activity. Arthritis & Rheumatism. 2012;64(9):2814-2823. doi:10.1002/art.34543. PMID 22810704.',
  'Hope HF, Hyrich KL, Anderson J, et al. The predictors of and reasons for non-adherence in an observational cohort of patients with rheumatoid arthritis commencing methotrexate. Rheumatology (Oxford). 2020;59(1):213-223. doi:10.1093/rheumatology/kez274. PMID 31302692.',
  'Pasma A, Schenk CV, Timman R, et al. Non-adherence to disease-modifying antirheumatic drugs is associated with higher disease activity in early arthritis patients in the first year of the disease. Arthritis Research & Therapy. 2015;17:281. doi:10.1186/s13075-015-0801-4. PMID 26449852.',
];
