Modify the EXISTING website/project only. Do NOT rebuild the website from scratch and do NOT remove or replace existing pages, layouts, features, navigation, login flows, or content unless specifically instructed below.

Preserve the current design, Ayurveda-inspired theme, branding, existing functionality, responsive layout, patient portal, doctor portal, and all existing features.

Implement the following changes carefully:

1. FIRST/LANDING PAGE
- Remove the Admin Login option completely from the first/landing page.
- Do NOT show Admin Login anywhere on the landing page.
- Keep the Patient Portal option.
- Keep the Doctor Portal option.
- The landing page should remain clean and simple.

2. DOCTOR PORTAL LOGIN
- When the user clicks "Doctor Portal" on the first page, take them DIRECTLY to the Doctor Login page.
- Do NOT take the user to the Patient Login page.
- The Doctor Portal must have its own login flow.
- Preserve the existing doctor authentication UI and functionality.
- Do not replace the doctor login with the patient login.

3. ADMIN LOGIN
- Remove Admin Login from the first/landing page.
- Move Admin Login to an appropriate separate location accessible only through the intended admin flow.
- Do not delete the admin functionality itself if it already exists; only remove it from the landing page.

4. PATIENT PORTAL — PRINT FUNCTION
- Make the existing Print functionality actually WORK.
- When the patient clicks Print, it must generate a printable version of the relevant patient information/record.
- The printout should contain the patient's description and relevant information about the user/patient.
- Include the appropriate medical record/history information that is currently displayed.
- Use a clean, professional medical-document layout when printing.
- Do not make Print a decorative/non-functional button.
- Ensure the browser print dialog opens correctly.

5. PATIENT PORTAL — SETTINGS
- Make the existing Settings section fully functional.
- Settings should not be a placeholder.
- Users should be able to view and modify the settings/options that are already intended by the current design.
- Preserve the existing Settings UI and improve functionality without unnecessarily changing its appearance.
- Make sure changes made in Settings are reflected in the patient portal.

6. DOCTOR PORTAL — SETTINGS
- Make the Settings section in the Doctor Portal fully functional as well.
- It should not be a dummy/placeholder page.
- Allow the doctor to manage the available profile/account/settings options.
- Preserve the current doctor portal design.

7. DOCTOR PORTAL — PATIENT REGISTRY
- Make the Patient Registry fully functional.
- The doctor should be able to view the registered patients.
- Patient records should be displayed clearly.
- Clicking a patient should open that patient's details/medical history according to the existing patient/doctor workflow.
- The registry should connect properly with the existing patient records and case-taking system.
- Do not create a disconnected dummy registry.

8. REMOVE GENDER OPTION
- Completely remove the Gender option from the relevant patient registration/profile/patient registry forms.
- Remove the field from the UI, forms, validation, and displayed patient information wherever it is currently used.
- Do not leave an empty Gender field or placeholder.

9. DOCTOR REPORT — REMOVE UNWANTED TEXT/OPTIONS
- In the Doctor Report/case report, remove the unwanted "Hi, boys" text completely.
- Remove any irrelevant or accidental text-detection text currently appearing in the doctor's report.
- Remove the unwanted "case study case" wording/duplicate wording from the doctor's report.
- The doctor report should contain only professional, relevant clinical information.
- Do NOT remove the actual case history, patient history, or medical report functionality.
- Clean up the report so it looks like a professional physician-ready clinical summary.

10. MULTIPLE LANGUAGES
- Make the website support multiple languages.
- Add a clear language selector that is accessible from the appropriate pages.
- The language selection should apply consistently to the patient portal and doctor portal UI.
- At minimum, support:
  • English
  • Hindi
  • Kannada
- Structure the language system so additional Indian languages can be added later.
- Translate UI labels, buttons, navigation, instructions, settings, case-taking prompts, and other interface text.
- Do NOT simply change a few headings; implement the language switching consistently across the website.
- Preserve medical meaning when translating.
- Allow the patient to select their preferred language during the patient workflow.
- Make sure language selection does not break existing functionality.

11. IMPORTANT FUNCTIONALITY RULE
Do NOT create static mock buttons that appear functional but do nothing.
Every existing button/feature mentioned above should perform its intended action.

12. DO NOT BREAK EXISTING FEATURES
Before making changes, inspect the existing project and preserve:
- Patient login/register
- Doctor login
- Patient dashboard
- Doctor dashboard
- Patient records
- Medical history
- Prescriptions
- Appointments
- Voice case-taking
- Case-taking workflow
- Adaptive questioning
- Existing AI-related functionality
- Existing patient/doctor navigation
- Existing profile functionality
- Existing timeline/history functionality
- Existing Ayurveda/AYUSH features
- Existing responsive/mobile layout
- Existing backend/API connections

Only make the changes specifically requested above.

13. FINAL NAVIGATION FLOW

Landing Page
├── Patient Portal → Patient Login/Register → Patient Dashboard
└── Doctor Portal → DIRECTLY Doctor Login → Doctor Dashboard

Admin Login must NOT appear on the Landing Page.

14. QUALITY CHECK
After implementing the changes, test the complete navigation and interactions:
- Landing page buttons
- Patient login
- Doctor login
- Patient Print
- Patient Settings
- Doctor Settings
- Patient Registry
- Patient record opening
- Doctor report
- Language switching
- Removal of Gender
- Removal of unwanted "Hi, boys", text-detection, and duplicate "case study case" content

IMPORTANT:
Do not rebuild the existing project.
Do not simplify the website by deleting existing functionality.
Do not replace working features with placeholders.
Modify the current implementation and preserve the existing design and functionality while applying the requested changes.