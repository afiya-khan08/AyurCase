FINAL MODIFICATION — DO NOT REBUILD

Inspect the CURRENT website completely before changing anything. This is the FINAL change request. Modify the existing project only. Preserve ALL existing working features, pages, design, navigation, responsive layout, backend/API connections, AI, AYUSH, case-taking, voice, records, prescriptions, appointments, etc.

Do NOT redesign, simplify by deleting features, create placeholders, or add unrequested features.

==================================================
1. LANDING + LOGIN
==================================================

Landing page should ONLY have:
• Patient Portal
• Doctor Portal

REMOVE Admin Login from the landing page.

Keep admin functionality elsewhere if it already exists.

Correct navigation:Patient Portal → Patient Login/Register → Patient Dashboard
Doctor Portal → DIRECTLY Doctor Login → Doctor Dashboard

Doctor Portal must NEVER open Patient Login.

==================================================
2. FIX ALL BROKEN PLACEHOLDER TEXT
==================================================

Search the ENTIRE project and fix/remove every occurrence of:

{{name}}
{name}
undefined
null
"Hi, boys"
"text detection"
"case study case"
debug/developer text
placeholder/template text

Especially fix "Welcome {{name}}".

If user's name exists → "Welcome, [actual name]"
If unavailable → "Welcome"

NO programming/template syntax should ever be visible.

==================================================
3. PATIENT RECORDS
==================================================

Restore the proper Records experience.

Record list/card initially shows only:
• Problem/Case Summary
• Record ID
• Date
• Doctor

Clicking a record opens detailed history:
• Chief complaint
• Start/duration
• Symptoms
• HPI
• Past medical/surgical history
• Medication/allergy history
• Family/personal history
• Investigations
• Doctor/date/Record ID
• Case details
• AYUSH information where applicable

Maintain Patient → Record → Detailed History.

Do not replace real records with generic welcome/placeholder content.

==================================================
4. PRINT — FIX EVERY PRINT BUTTON
==================================================

EVERY existing Print function must actually work.

Patient Record Print:
• Print only the selected record
• Open the browser's actual print dialog
• Include patient name/info, Record ID, date, doctor, case summary, relevant medical history, investigations, prescriptions and AYUSH information where applicable
• Professional medical-document layout
• Hide sidebar, navigation, buttons and unnecessary UI

Prescription Print and Doctor Report Print must also work if those Print buttons already exist.

Never print empty/unrelated content or dashboard UI.

TEST every Print button.==================================================
5. PATIENT + DOCTOR SETTINGS
==================================================

Make BOTH Settings sections functional, not placeholders.

Patient Settings:
• Profile
• Language
• Notifications
• Privacy/consent
• Account preferences
• Logout

Doctor Settings:
• Doctor profile
• Professional information
• Language
• Notifications/preferences
• Account
• Logout

Changes should actually update the application state.==================================================
6. DOCTOR PATIENT REGISTRY
==================================================

Make Patient Registry functional.

Doctor can:
• View registered patients
• Search
• Select patient
• Open patient details
• View medical history
• Records
• Prescriptions
• Current case
• Structured history
• AI summary where available

Use actual connected patient/record data, not a disconnected dummy table.

Flow:
Doctor Login → Dashboard → Patient Registry → Patient → Details → Records/History → Current Case → Review

====================================================================================================
7. GENDER — KEEP INFORMATION, REMOVE SORTING
==================================================

DO NOT completely remove Gender.

Gender may remain wherever it is required for:
• Patient registration
• Patient profile
• Patient medical information
• Patient records
• Doctor's patient details
• Relevant forms

However, there must be NO gender-based sorting or filtering.

REMOVE/DISABLE:
• Sort by Gender
• Filter by Gender
• Gender-based patient registry sorting
• Gender filter dropdown
• Any gender-based categorization used only for sorting/filtering

The Patient Registry should NOT provide an option such as:
"Male / Female / Other" for filtering or sorting patients.

Gender can still be displayed as normal patient information where appropriate.

Do NOT remove legitimate gender information from registration or medical records.

==================================================
8. DOCTOR REPORT
==================================================

Make the report professional.

Remove:
• "Hi, boys"
• Text-detection artifacts
• "case study case"
• Duplicate/broken wording
• Debug/AI implementation text
• Placeholder variables

Keep actual clinical information:
• Patient details
• Record ID
• Chief complaint
• History
• Medical history
• Medication/allergy information
• Investigations
• Current case
• Structured history
• AI summary
• Red flags where applicable
• AYUSH parameters where applicable

AI is an assistant only; do not present autonomous diagnosis.

==================================================
9. START CASE + VOICE CASE TAKING
==================================================

Voice Case Taking MUST be included inside the Start Case workflow.

Required:

Start New Case
→ Complaint
→ Voice OR touch/text input
→ Voice transcription where used
→ Adaptive questions
→ Structured history
→ Review
→ Complete

Preserve both voice and normal touch/text input.

Voice must actually:
• Start/stop recording
• Transcribe
• Show transcript
• Allow review/edit
• Continue to next question
• Save the answer into the current case
• Include it in the final structured history

Do NOT make Voice Case Taking a disconnected feature.==================================================
10. START CASE — DUPLICATE ARROWS
==================================================

There are currently TWO Continue arrows/buttons.

Remove the duplicate.

Every Start Case step must have:
• ONE Continue action
• ONE Back action where appropriate
• No overlapping/duplicate navigation controls

Check ALL case-taking screens.

==================================================
11. ADAPTIVE CASE TAKING
==================================================

Preserve adaptive questioning based on:
• Chief complaint
• Previous answers
• Relevant patient information
• Existing history

Avoid unnecessary duplicate questions.

==================================================
12. NOTIFICATIONS
==================================================

Make the notification bar/dropdown functional.

Clicking a notification must open the correct module:

Appointment → Appointments
Medical record → Medical Records/My Records
Prescription → Prescriptions
Case → Current Case/relevant case
Settings-related → Settings where applicable

Also verify:
• Notification icon
• Count
• List
• Read/unread state where already supported
• Close behavior
• Correct navigation

No dead notification links.

==================================================
13. MULTI-LANGUAGE
==================================================

Support at minimum:
• English
• Hindi
• Kannada

Add a functional language selector.

Language switching must consistently update:
• Landing page
• Patient portal
• Doctor portal
• Navigation
• Buttons
• Forms
• Settings
• Case taking
• Voice instructions
• Notifications
• Relevant reports/system messages

Build it so more Indian languages can be added later.==================================================
14. PROFILE + PRESCRIPTIONS + APPOINTMENTS
==================================================

Patient Profile should contain:
• Name
• Personal/contact information
• Medical/clinical history

Medical/clinical history → My Records.

Prescriptions must retain the existing two-view structure:

View 1:
• Medicine
• Dosage
• Frequency
• Duration
• Doctor
• Hospital/basic information
• Record ID
• Date

View 2:
• Detailed medicine/prescription information

Keep clear X/Close button.

Preserve appointment functionality, including appointment details and notification navigation.

==================================================
15. DOCTOR DASHBOARD + PATIENT DETAILS
==================================================

Keep the doctor dashboard simple and easy to understand.

Doctor should have access to:
• Patient Registry
• Current cases
• Patient history
• Records
• Prescriptions
• Appointments
• Reports
• Notifications
• Settings

Selecting a patient must open connected:
• Patient details
• Medical history
• Previous records
• Current case
• Prescriptions
• Timeline
• AI summary
• Relevant alerts

==================================================
16. FIX VISUAL GAPS/SMALL UI ERRORS
==================================================

Inspect every page and fix obvious:
• Uneven/large gaps
• Misalignment
• Incorrect padding
• Overlapping elements
• Text overflow
• Broken icons
• Incorrect button placement
• Empty sections
• Inconsistent spacing/heading sizes
• Mobile/tablet layout problems

Do NOT redesign the UI; only fix obvious issues.

==================================================
17. FINAL FULL PROJECT AUDIT
==================================================

Before finishing, test EVERY major flow:

PATIENT:
☐ Login/Register
☐ Dashboard
☐ Profile
☐ Records + details
☐ Print
☐ Prescription + Print
☐ Appointments
☐ Start Case
☐ Touch/Text Case Taking
☐ Voice Case Taking
☐ Adaptive Questions
☐ Complete Case
☐ Settings
☐ Notifications + navigation
☐ Language
☐ Logout

DOCTOR:
☐ Direct Doctor Login
☐ Dashboard
☐ Patient Registry + Search
☐ Patient Details
☐ History/Records
☐ Current Case
☐ Voice/case information
☐ Doctor Report + Print
☐ Prescriptions
☐ Appointments
☐ Settings
☐ Notifications + navigation
☐ Language
☐ Logout

GLOBAL:
☐ Admin removed from landing
☐ Gender removed
☐ No {{name}} / {name}
☐ No undefined/null
☐ No "Hi, boys"
☐ No text-detection artifacts
☐ No "case study case"
☐ No duplicate Continue arrows
☐ No dead buttons
☐ No broken navigation
☐ No broken Print
☐ No broken Settings
☐ No broken Notifications
☐ No broken Registry
☐ No broken Voice Case Taking
☐ No unexplained visual gaps
☐ Existing functionality preserved

==================================================
FINAL FREEZE
==================================================

After completing ALL items above, STOP.

Do NOT:
• Rebuild
• Redesign
• Remove existing features
• Add new features
• Change the theme unnecessarily
• Change working navigation unnecessarily
• Replace functionality with placeholders

ONLY fix, restore, implement and test the items above.

This must be the FINAL stable, functional, demo-ready version.