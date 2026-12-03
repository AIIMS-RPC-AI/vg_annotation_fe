// Generated from the EMR anatomy recipes (MIT). Outline views only; geometry lives in ./svg/<asset>.
// Bump nothing here by hand: saved marks are tied to each outline's intrinsic size.
export interface AnatomyView {
  id: string;
  group: string;
  label: string;
  asset: string;
  width: number;
  height: number;
  description: string;
}

export const ANATOMY_VIEWS: readonly AnatomyView[] = [
  {
    "id": "external-eye-od",
    "group": "eye-external",
    "label": "External eye — right eye (OD)",
    "asset": "eye-external/external-eye-od.svg",
    "width": 1400,
    "height": 1000,
    "description": "Outline of the right eye seen from the front: upper and lower lids with lash line, lid creases, palpebral aperture, iris and pupil, and the caruncle at the nasal canthus; nasal side on the viewer's right, labelled OD, N and T."
  },
  {
    "id": "external-eye-os",
    "group": "eye-external",
    "label": "External eye — left eye (OS)",
    "asset": "eye-external/external-eye-os.svg",
    "width": 1400,
    "height": 1000,
    "description": "Outline of the left eye seen from the front: upper and lower lids with lash line, lid creases, palpebral aperture, iris and pupil, and the caruncle at the nasal canthus; nasal side on the viewer's left, labelled OS, N and T."
  },
  {
    "id": "anterior-segment-od",
    "group": "anterior-segment",
    "label": "Anterior segment — right eye (OD)",
    "asset": "anterior-segment/anterior-segment-od.svg",
    "width": 1400,
    "height": 1000,
    "description": "Slit-lamp style cross-section of the right anterior segment with anterior at the top: cornea, anterior chamber, iris, lens, angle, ciliary body and sclera; nasal side on the viewer's right, labelled OD, N and T."
  },
  {
    "id": "anterior-segment-os",
    "group": "anterior-segment",
    "label": "Anterior segment — left eye (OS)",
    "asset": "anterior-segment/anterior-segment-os.svg",
    "width": 1400,
    "height": 1000,
    "description": "Slit-lamp style cross-section of the left anterior segment with anterior at the top: cornea, anterior chamber, iris, lens, angle, ciliary body and sclera; nasal side on the viewer's left, labelled OS, N and T."
  },
  {
    "id": "angle-gonioscopy-od",
    "group": "anterior-segment",
    "label": "Angle gonioscopy chart — right eye (OD)",
    "asset": "anterior-segment/angle-gonioscopy-od.svg",
    "width": 1400,
    "height": 1000,
    "description": "Gonioscopy angle chart of the right eye: concentric rings for Schwalbe's line, trabecular meshwork, scleral spur, ciliary body band and iris root, split into superior, nasal, inferior and temporal quadrants with clock hours 12, 3, 6 and 9; nasal on the viewer's right, labelled OD."
  },
  {
    "id": "angle-gonioscopy-os",
    "group": "anterior-segment",
    "label": "Angle gonioscopy chart — left eye (OS)",
    "asset": "anterior-segment/angle-gonioscopy-os.svg",
    "width": 1400,
    "height": 1000,
    "description": "Gonioscopy angle chart of the left eye: concentric rings for Schwalbe's line, trabecular meshwork, scleral spur, ciliary body band and iris root, split into superior, nasal, inferior and temporal quadrants with clock hours 12, 3, 6 and 9; nasal on the viewer's left, labelled OS."
  },
  {
    "id": "angle-structures",
    "group": "anterior-segment",
    "label": "Iridocorneal angle structures",
    "asset": "anterior-segment/angle-structures.svg",
    "width": 1400,
    "height": 1000,
    "description": "Enlarged schematic cross-section of the iridocorneal angle with anterior up: cornea, Schwalbe's line, trabecular meshwork, Schlemm's canal, scleral spur, ciliary body band, iris root, ciliary body and sclera."
  },
  {
    "id": "cornea-od",
    "group": "cornea",
    "label": "Cornea — right eye (OD)",
    "asset": "cornea/cornea-od.svg",
    "width": 1200,
    "height": 1200,
    "description": "Circular cornea of the right eye with limbus ring, dashed pupil outline, centre cross lines and clock-hour ticks with 12, 3, 6 and 9 labelled; nasal side on the viewer's right, labelled OD, N and T."
  },
  {
    "id": "cornea-os",
    "group": "cornea",
    "label": "Cornea — left eye (OS)",
    "asset": "cornea/cornea-os.svg",
    "width": 1200,
    "height": 1200,
    "description": "Circular cornea of the left eye with limbus ring, dashed pupil outline, centre cross lines and clock-hour ticks with 12, 3, 6 and 9 labelled; nasal side on the viewer's left, labelled OS, N and T."
  },
  {
    "id": "lens-cross-section",
    "group": "lens",
    "label": "Lens — sagittal cross-section",
    "asset": "lens/lens-cross-section.svg",
    "width": 1400,
    "height": 1000,
    "description": "Sagittal schematic of the crystalline lens with anterior up: anterior and posterior capsule, cortex and nucleus, zonules, ciliary body and processes on both sides, and the iris for context."
  },
  {
    "id": "lens-slit-section",
    "group": "lens",
    "label": "Lens — slit-lamp optical section",
    "asset": "lens/lens-slit-section.svg",
    "width": 1400,
    "height": 1000,
    "description": "Slit-lamp optical section of the lens with anterior up and the slit beam marked: anterior capsule, anterior cortex, adult, infantile, fetal and embryonic nuclear zones, posterior cortex and posterior capsule, for grading nuclear opacity."
  },
  {
    "id": "lens-retroillumination-od",
    "group": "lens",
    "label": "Lens retroillumination — right eye (OD)",
    "asset": "lens/lens-retroillumination-od.svg",
    "width": 1200,
    "height": 1200,
    "description": "Red-reflex retroillumination chart of the right lens: dilated pupil circle with dashed zone rings and clock-hour radials, 12, 3, 6 and 9 labelled; nasal on the viewer's right, labelled OD, N and T."
  },
  {
    "id": "lens-retroillumination-os",
    "group": "lens",
    "label": "Lens retroillumination — left eye (OS)",
    "asset": "lens/lens-retroillumination-os.svg",
    "width": 1200,
    "height": 1200,
    "description": "Red-reflex retroillumination chart of the left lens: dilated pupil circle with dashed zone rings and clock-hour radials, 12, 3, 6 and 9 labelled; nasal on the viewer's left, labelled OS, N and T."
  },
  {
    "id": "retina-posterior-pole-od",
    "group": "retina",
    "label": "Retina posterior pole — right eye (OD)",
    "asset": "retina/retina-posterior-pole-od.svg",
    "width": 1200,
    "height": 1200,
    "description": "Fundus outline of the right posterior pole: optic disc with cup, macula and fovea, and the superior and inferior vascular arcades; optic disc on the viewer's right (nasal), labelled OD, N, T, S and I."
  },
  {
    "id": "retina-posterior-pole-os",
    "group": "retina",
    "label": "Retina posterior pole — left eye (OS)",
    "asset": "retina/retina-posterior-pole-os.svg",
    "width": 1200,
    "height": 1200,
    "description": "Fundus outline of the left posterior pole: optic disc with cup, macula and fovea, and the superior and inferior vascular arcades; optic disc on the viewer's left (nasal), labelled OS, N, T, S and I."
  },
  {
    "id": "retina-peripheral-od",
    "group": "retina",
    "label": "Retina peripheral chart — right eye (OD)",
    "asset": "retina/retina-peripheral-od.svg",
    "width": 1200,
    "height": 1200,
    "description": "Peripheral retinal chart of the right eye: concentric rings for the posterior pole, equator and ora serrata, twelve clock-hour radial lines, optic disc and macula, with 12, 3, 6 and 9 labelled; nasal side on the viewer's right, labelled OD, N and T."
  },
  {
    "id": "retina-peripheral-os",
    "group": "retina",
    "label": "Retina peripheral chart — left eye (OS)",
    "asset": "retina/retina-peripheral-os.svg",
    "width": 1200,
    "height": 1200,
    "description": "Peripheral retinal chart of the left eye: concentric rings for the posterior pole, equator and ora serrata, twelve clock-hour radial lines, optic disc and macula, with 12, 3, 6 and 9 labelled; nasal side on the viewer's left, labelled OS, N and T."
  },
  {
    "id": "optic-disc-od",
    "group": "optic-disc",
    "label": "Optic disc — right eye (OD)",
    "asset": "optic-disc/optic-disc-od.svg",
    "width": 1200,
    "height": 1200,
    "description": "Enlarged optic disc of the right eye with dashed cup outline, neuroretinal rim, vessels exiting nasally and ISNT sectors labelled I, S, N and T; nasal side on the viewer's right, labelled OD."
  },
  {
    "id": "optic-disc-os",
    "group": "optic-disc",
    "label": "Optic disc — left eye (OS)",
    "asset": "optic-disc/optic-disc-os.svg",
    "width": 1200,
    "height": 1200,
    "description": "Enlarged optic disc of the left eye with dashed cup outline, neuroretinal rim, vessels exiting nasally and ISNT sectors labelled I, S, N and T; nasal side on the viewer's left, labelled OS."
  },
  {
    "id": "oct-macula-bscan-od",
    "group": "oct",
    "label": "OCT macula B-scan — right eye (OD)",
    "asset": "oct/oct-macula-bscan-od.svg",
    "width": 1600,
    "height": 1000,
    "description": "Schematic horizontal OCT B-scan through the fovea of the right eye: central foveal pit with the retinal layers from ILM to sclera labelled, clear space between the RPE and neurosensory retina and beneath the RPE; nasal on the viewer's right, labelled OD, N and T."
  },
  {
    "id": "oct-macula-bscan-os",
    "group": "oct",
    "label": "OCT macula B-scan — left eye (OS)",
    "asset": "oct/oct-macula-bscan-os.svg",
    "width": 1600,
    "height": 1000,
    "description": "Schematic horizontal OCT B-scan through the fovea of the left eye: central foveal pit with the retinal layers from ILM to sclera labelled, clear space between the RPE and neurosensory retina and beneath the RPE; nasal on the viewer's left, labelled OS, N and T."
  },
  {
    "id": "oct-disc-bscan-od",
    "group": "oct",
    "label": "OCT optic disc B-scan — right eye (OD)",
    "asset": "oct/oct-disc-bscan-od.svg",
    "width": 1600,
    "height": 1000,
    "description": "Schematic horizontal OCT B-scan through the optic nerve head of the right eye: optic cup, RNFL thickening at the neuroretinal rim, Bruch's membrane opening and lamina cribrosa; nasal on the viewer's right, labelled OD, N and T."
  },
  {
    "id": "oct-disc-bscan-os",
    "group": "oct",
    "label": "OCT optic disc B-scan — left eye (OS)",
    "asset": "oct/oct-disc-bscan-os.svg",
    "width": 1600,
    "height": 1000,
    "description": "Schematic horizontal OCT B-scan through the optic nerve head of the left eye: optic cup, RNFL thickening at the neuroretinal rim, Bruch's membrane opening and lamina cribrosa; nasal on the viewer's left, labelled OS, N and T."
  },
  {
    "id": "oct-etdrs-grid-od",
    "group": "oct",
    "label": "OCT ETDRS grid — right eye (OD)",
    "asset": "oct/oct-etdrs-grid-od.svg",
    "width": 1200,
    "height": 1200,
    "description": "ETDRS macular grid of the right eye: 1, 3 and 6 mm rings, central subfield and inner and outer superior, nasal, inferior and temporal sectors split by diagonals; nasal on the viewer's right, labelled OD."
  },
  {
    "id": "oct-etdrs-grid-os",
    "group": "oct",
    "label": "OCT ETDRS grid — left eye (OS)",
    "asset": "oct/oct-etdrs-grid-os.svg",
    "width": 1200,
    "height": 1200,
    "description": "ETDRS macular grid of the left eye: 1, 3 and 6 mm rings, central subfield and inner and outer superior, nasal, inferior and temporal sectors split by diagonals; nasal on the viewer's left, labelled OS."
  },
  {
    "id": "ocular-motility-chart",
    "group": "ocular-motility",
    "label": "Ocular motility — nine gaze positions",
    "asset": "ocular-motility/ocular-motility-chart.svg",
    "width": 1400,
    "height": 1200,
    "description": "Three-by-three grid of the nine diagnostic gaze positions, each cell showing both eyes with the gaze direction; the patient's right eye is on the viewer's left, labelled R and L."
  },
  {
    "id": "skull-lateral-right",
    "group": "skull-brain",
    "label": "Skull — right lateral",
    "asset": "skull-brain/skull-lateral-right.svg",
    "width": 1400,
    "height": 1000,
    "description": "Right lateral skull with the face to the right of the drawing: coronal, lambdoid and squamous sutures, orbit, zygomatic arch, mandible, external auditory meatus and mastoid, with pterion, asterion, nasion and inion marked."
  },
  {
    "id": "skull-lateral-left",
    "group": "skull-brain",
    "label": "Skull — left lateral",
    "asset": "skull-brain/skull-lateral-left.svg",
    "width": 1400,
    "height": 1000,
    "description": "Left lateral skull with the face to the left of the drawing: coronal, lambdoid and squamous sutures, orbit, zygomatic arch, mandible, external auditory meatus and mastoid, with pterion, asterion, nasion and inion marked."
  },
  {
    "id": "skull-superior",
    "group": "skull-brain",
    "label": "Skull — superior (vertex)",
    "asset": "skull-brain/skull-superior.svg",
    "width": 1000,
    "height": 1200,
    "description": "Vertex view of the skull, anterior at the top, patient right on the right of the drawing, with the coronal, sagittal and lambdoid sutures, bregma, lambda and Kocher's point on each side."
  },
  {
    "id": "brain-lateral-left",
    "group": "skull-brain",
    "label": "Brain — left lateral",
    "asset": "skull-brain/brain-lateral-left.svg",
    "width": 1400,
    "height": 1000,
    "description": "Left cerebral hemisphere seen from the left, frontal pole to the left of the drawing: frontal, parietal, temporal and occipital lobes, central sulcus, Sylvian fissure, cerebellum and brainstem."
  },
  {
    "id": "brain-lateral-right",
    "group": "skull-brain",
    "label": "Brain — right lateral",
    "asset": "skull-brain/brain-lateral-right.svg",
    "width": 1400,
    "height": 1000,
    "description": "Right cerebral hemisphere seen from the right, frontal pole to the right of the drawing: frontal, parietal, temporal and occipital lobes, central sulcus, Sylvian fissure, cerebellum and brainstem."
  },
  {
    "id": "brain-medial",
    "group": "skull-brain",
    "label": "Brain — midsagittal",
    "asset": "skull-brain/brain-medial.svg",
    "width": 1400,
    "height": 1000,
    "description": "Midsagittal brain with anterior to the left of the drawing: corpus callosum, thalamus, lateral and fourth ventricles, cerebellum, brainstem and pituitary gland."
  },
  {
    "id": "brain-axial",
    "group": "skull-brain",
    "label": "Brain — axial (ventricles and basal ganglia)",
    "asset": "skull-brain/brain-axial.svg",
    "width": 1200,
    "height": 1200,
    "description": "Axial slice at the lateral ventricles and basal ganglia in radiological orientation: anterior at the top, patient right on the left of the drawing, with cortex, ventricles, caudate, lentiform nucleus, thalamus, internal capsule and falx."
  },
  {
    "id": "spine-sagittal-neuro",
    "group": "neuro-spine",
    "label": "Spine — sagittal (C2 to S1)",
    "asset": "neuro-spine/spine-sagittal-neuro.svg",
    "width": 1000,
    "height": 2000,
    "description": "Sagittal spine from C2 to S1, anterior to the left of the drawing, with vertebral bodies, intervertebral discs, spinal canal, cord ending at L1-L2 and cauda equina below, each level labelled."
  },
  {
    "id": "spinal-cord-cross-section",
    "group": "neuro-spine",
    "label": "Spinal cord — cross-section",
    "asset": "neuro-spine/spinal-cord-cross-section.svg",
    "width": 1200,
    "height": 1000,
    "description": "Spinal cord cross-section with anterior at the top and patient right on the left of the drawing: grey matter dorsal and ventral horns, dorsal columns, lateral corticospinal and spinothalamic tracts, dorsal and ventral roots."
  },
  {
    "id": "brachial-plexus-right",
    "group": "neuro-spine",
    "label": "Brachial plexus — right",
    "asset": "neuro-spine/brachial-plexus-right.svg",
    "width": 1400,
    "height": 1000,
    "description": "Schematic right brachial plexus in anterior view with the spine at the right of the drawing: roots C5 to T1, trunks, divisions, cords and the musculocutaneous, axillary, radial, median and ulnar nerves."
  },
  {
    "id": "head-front",
    "group": "head-scalp",
    "label": "Head — front",
    "asset": "head-scalp/head-front.svg",
    "width": 1000,
    "height": 1200,
    "description": "Head and upper neck seen from the front, with the frontal hairline, ears, eyes, nose and mouth as light landmarks. The patient's right is on the viewer's left, marked R."
  },
  {
    "id": "head-back",
    "group": "head-scalp",
    "label": "Head — back",
    "asset": "head-scalp/head-back.svg",
    "width": 1000,
    "height": 1200,
    "description": "Head and upper neck seen from behind, with the ears, the occipital prominence, the nape hairline and a dashed midline over the scalp. The patient's right is on the viewer's right, marked R."
  },
  {
    "id": "head-vertex",
    "group": "head-scalp",
    "label": "Head — vertex",
    "asset": "head-scalp/head-vertex.svg",
    "width": 1000,
    "height": 1000,
    "description": "Top of the head seen from above with the nose at the top of the image, the ears at the sides, the anterior hairline and a dashed sagittal midline. The patient's right is on the viewer's right, marked R."
  },
  {
    "id": "head-right-side",
    "group": "head-scalp",
    "label": "Head — right side",
    "asset": "head-scalp/head-right-side.svg",
    "width": 1000,
    "height": 1200,
    "description": "Head and upper neck seen from the patient's right side, facing the viewer's right, with the ear, hairline and jaw line as landmarks. Anterior (A) is on the right of the image and posterior (P) on the left."
  },
  {
    "id": "head-left-side",
    "group": "head-scalp",
    "label": "Head — left side",
    "asset": "head-scalp/head-left-side.svg",
    "width": 1000,
    "height": 1200,
    "description": "Head and upper neck seen from the patient's left side, facing the viewer's left, with the ear, hairline and jaw line as landmarks. Anterior (A) is on the left of the image and posterior (P) on the right."
  },
  {
    "id": "whole-body-anterior",
    "group": "whole-body",
    "label": "Whole body — anterior",
    "asset": "whole-body/whole-body-anterior.svg",
    "width": 800,
    "height": 1600,
    "description": "Standing figure seen from the front in anatomical position, arms slightly away from the trunk with palms forward. The patient's right is on the viewer's left, marked R."
  },
  {
    "id": "whole-body-posterior",
    "group": "whole-body",
    "label": "Whole body — posterior",
    "asset": "whole-body/whole-body-posterior.svg",
    "width": 800,
    "height": 1600,
    "description": "Standing figure seen from behind in anatomical position, arms slightly away from the trunk, with the spine and scapulae marked. The patient's right is on the viewer's right, marked R."
  },
  {
    "id": "whole-body-right-lateral",
    "group": "whole-body",
    "label": "Whole body — right lateral",
    "asset": "whole-body/whole-body-right-lateral.svg",
    "width": 800,
    "height": 1600,
    "description": "Standing figure seen from the patient's right side, facing the viewer's right, arm hanging by the side. Anterior (A) is on the right of the image and posterior (P) on the left."
  },
  {
    "id": "whole-body-left-lateral",
    "group": "whole-body",
    "label": "Whole body — left lateral",
    "asset": "whole-body/whole-body-left-lateral.svg",
    "width": 800,
    "height": 1600,
    "description": "Standing figure seen from the patient's left side, facing the viewer's left, arm hanging by the side. Anterior (A) is on the left of the image and posterior (P) on the right."
  }
];
