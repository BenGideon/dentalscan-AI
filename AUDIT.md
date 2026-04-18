## DentalScan Technical & UX Audit

- The **5-step flow** is clear, approachable, and easy to follow.
- One specific **copy collision** hurts clarity: "**Look straight at the camera and show your teeth gently.**" overlaps with "**Autocapture active - position yourself.**" Other messages appeared fine.
- Guidance targets the **face** more than the **mouth/teeth**. The clinical target is **dental visibility**, so the overlay should anchor the **mouth/teeth region**, not just facial centering.
- **Teeth validation** appears too permissive. The timer started when only a **slight amount of teeth** was visible.
- Validation also appears to check only the **start of capture**, not the **full countdown**. I could briefly show teeth, trigger the timer, hide them, and still get a completed capture.
- I intentionally **hid my teeth** and the demo still returned findings, including "**Possible Mouth Ulcer**" at **100% confidence**. That suggests **low-evidence inputs** can still produce **overly certain outputs**.
- The product should support an **insufficient image quality** state instead of accepting **weak captures** and presenting **confident findings**.
- On mobile, camera quality will vary with **hand jitter**, **lighting changes**, **autofocus/exposure shifts**, and **device/browser differences**.
- **Quality gating** should be continuous across the **full timer window** and check **framing**, **steadiness**, **distance**, **lighting**, and **sustained tooth visibility**.
- A short **pre-scan checklist** would likely improve success rate: **face a light source**, **align your face**, **remove glasses**, **tuck hair behind your ears**, and **open your mouth wide enough** for teeth to be fully visible in every angle.
- A stronger **mobile capture experience** would combine a **mouth-centered guide**, **continuous quality feedback**, and clearer **pass/fail states** before auto-capture.
