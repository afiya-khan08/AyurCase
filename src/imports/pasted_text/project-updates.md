IMPORTANT: MODIFY THE EXISTING PROJECT ONLY. DO NOT REDESIGN, REBUILD, RESTRUCTURE, REMOVE, OR CHANGE ANYTHING THAT IS NOT EXPLICITLY REQUESTED BELOW.

The current project must remain visually and functionally identical everywhere else. Preserve all existing:
- UI design
- colors
- fonts
- typography
- spacing
- sizes
- cards
- buttons
- icons
- logos
- images
- layouts
- pages
- navigation
- existing content
- existing functionality
- data
- component structure

ONLY FIX THE FOLLOWING ITEMS:

1. BRAND NAME
- The current brand text is incorrectly displaying "nav.brand".
- Change ONLY the displayed brand name from "nav.brand" to "AyurCase".
- Keep the existing logo, position, styling, size, font, colors, and navigation exactly unchanged.
- Do not change anything else in the navigation.

2. PRINT SCREEN — ADD BACK/CLOSE CONTROL
- The existing Print icon/function is already working. DO NOT change the print functionality.
- When the Print view/page/modal opens, it currently has no way to return.
- Add a clear Back or Close control to the Print view so the user can return to exactly the previous screen.
- The control must work.
- It must close/exit the Print view and return to the previous page/state without refreshing or losing data.
- Do not modify the existing Print icon or its appearance unless absolutely required for functionality.
- Do not change the actual printable content or print layout.

3. CASE / START CASE — VOICE TAKING FOR ALL MAJOR DATA ENTRIES
- In the Case / Start Case workflow, add voice-taking/input capability for ALL major patient-data entry fields.
- The user must be able to speak instead of manually typing the information.
- Voice input must work field-by-field and place the recognized speech into the corresponding field.
- Keep the existing manual text input fully functional.
- Do NOT remove or replace the existing fields.
- Do NOT change the existing field layout or design.
- Do NOT add unnecessary voice controls to small/non-data UI elements.
- Apply voice input to the major clinical/patient data-entry fields throughout the Start Case workflow.
- Ensure the voice input does not overwrite other fields or place information in the wrong field.
- Preserve all existing validation and navigation behavior.

4. FIRST HERO PAGE — ADD ADMIN PORTAL
- At the bottom of the FIRST/HOME HERO PAGE, there are currently portal options for:
  Patient Portal
  Doctor Portal
- Add one additional portal option:
  Admin Portal
- The final three portal options must be:
  Patient Portal | Doctor Portal | Admin Portal
- Match the existing portal buttons/cards exactly in style, spacing, typography, size, alignment, and appearance.
- Do not redesign the hero page.
- Do not change the existing Patient Portal or Doctor Portal buttons except to ensure their links work correctly.

5. PORTAL NAVIGATION
Make the three portal options on the first hero page functional:

- Clicking "Patient Portal" → open the existing Patient Portal sign-in page.
- Clicking "Doctor Portal" → open the existing Doctor Portal sign-in page.
- Clicking "Admin Portal" → open the existing Admin Portal sign-in page.

IMPORTANT:
- Use the existing portal/sign-in pages already present in the project.
- Do NOT create duplicate sign-in pages if they already exist.
- Do NOT redesign any sign-in page.
- Do NOT change authentication UI.
- Only connect the buttons to the correct existing destinations.
- Admin Portal should follow the same navigation pattern as Patient Portal and Doctor Portal.

6. DUPLICATE ARROW ICONS — CONTINUE / PREVIOUS
- Carefully inspect the entire Case / Start Case workflow.
- There are places such as "Continue" and "Previous" where two arrow marks/icons are appearing together.
- Fix ONLY the duplicated arrow issue.
- Each Continue control must show exactly ONE intended arrow icon.
- Each Previous control must show exactly ONE intended arrow icon.
- Remove only the duplicate/extra arrow rendering.
- Preserve the existing button text, styling, position, size, spacing, and intended arrow direction.
- Check ALL steps/screens in the workflow, not just the first occurrence.
- Do not change any other icons.

7. DOCTOR PORTAL — AYURCARE VOICE TAKING
Add the requested voice-taking feature ONLY inside the existing Doctor Portal.

Feature name:
"AyurCare Voice Taking"

Purpose:
Allow the doctor to speak naturally during a patient consultation and automatically convert the conversation into a structured clinical summary.

Requirements:
- Add the feature inside the existing Doctor Portal without redesigning the rest of the Doctor Portal.
- Provide a clear Start Recording / Voice Taking control.
- The doctor should be able to speak naturally during the consultation.
- Capture the spoken conversation through voice input.
- Convert speech to text.
- Process the complete conversation and generate a concise, clinically useful summary.
- The summary should be displayed for the doctor to review before sending.
- Provide an appropriate Send/Forward action for the summary.
- The doctor must be able to review the generated summary before it is sent.
- The summary should then be forwarded to the existing Pharmacy workflow/module.
- The pharmacy should receive the generated summary as the consultation/pharmacy information.
- Do NOT send raw conversation audio to the pharmacy unless the existing project specifically requires it.
- Send the summarized text/structured information to the Pharmacy workflow.
- Keep the existing Doctor Portal design and workflow unchanged outside this feature.

The summary should intelligently capture relevant information from the consultation, such as:
- Patient complaints/reason for visit
- Symptoms
- Relevant history mentioned
- Clinical observations mentioned by the doctor
- Assessment/diagnosis mentioned
- Medicines or treatment mentioned
- Dosage/instructions when spoken
- Relevant pharmacy instructions
- Follow-up instructions

Do NOT invent clinical information that was not spoken.

8. AYURCARE VOICE TAKING DATA FLOW
The intended flow is:

Doctor Portal
→ AyurCare Voice Taking
→ Start voice recording
→ Doctor speaks
→ Speech-to-text
→ Conversation processed
→ Clinical summary generated
→ Doctor reviews summary
→ Doctor confirms/sends
→ Summary forwarded to Pharmacy

Make this flow actually functional within the existing project.

9. ABOUT DESCRIPTION
- Fix ONLY the incorrect About description/text if there is an existing About description that is currently incorrect.
- Do not redesign the About section.
- Do not change its layout, styling, images, spacing, or other content.
- Only correct the description/content that is wrong.
- If the existing About description is already correct, leave it completely unchanged.

10. FINAL STRICT RESTRICTION
DO NOT make any additional improvements, redesigns, enhancements, refactoring, styling changes, content changes, or feature additions.

Do NOT:
- change colors
- change fonts
- change logos
- change images
- change page layouts
- change existing button designs
- rename existing pages
- remove existing features
- remove existing fields
- change existing navigation
- change existing authentication
- change existing patient/doctor workflows
- change existing data
- change responsive behavior
- add animations
- add unnecessary UI
- create duplicate pages
- change anything merely because you think it could be improved

ONLY implement the exact fixes and additions listed above.

Before finishing, inspect the complete existing project and verify:
1. "nav.brand" is displayed as "AyurCase".
2. Print still works and Print view now has a working Back/Close control.
3. Major Start Case data-entry fields support voice input while manual input still works.
4. First hero page shows Patient Portal, Doctor Portal, and Admin Portal.
5. All three portal buttons open their correct existing sign-in pages.
6. No Continue/Previous buttons contain duplicate arrows.
7. AyurCare Voice Taking works inside Doctor Portal.
8. Doctor speech becomes text and then a summary.
9. Doctor can review and confirm the summary.
10. Confirmed summary reaches the Pharmacy workflow.
11. About description is corrected only where necessary.
12. Everything else remains exactly as it was.

DO NOT CHANGE ANYTHING ELSE.