# Make My Existing Frontend Fully Multilingual

I have an existing healthcare frontend prototype called **AyurCase**. Your task is to convert the existing frontend into a **fully functional multilingual application** without redesigning or breaking the existing UI, functionality, navigation, or Firebase backend.

## 1. IMPORTANT — DO NOT REDESIGN

First inspect the entire existing frontend.

Do NOT:

* Redesign the UI
* Change the existing layout
* Change colors, fonts, spacing, cards, buttons, icons, or navigation
* Remove existing functionality
* Replace existing components unnecessarily
* Break Firebase Authentication, Firestore, Storage, or existing backend functionality

Only make the changes necessary to introduce multilingual support.

The existing frontend should look and behave exactly the same when English is selected.

---

# 2. LANGUAGES

Support these languages:

1. English
2. Hindi — हिन्दी
3. Kannada — ಕನ್ನಡ
4. Telugu — తెలుగు
5. Tamil — தமிழ்
6. Malayalam — മലയാളം
7. Marathi — मराठी
8. Bengali — বাংলা

Design the language system so additional languages can easily be added later.

---

# 3. LANGUAGE SELECTOR

Add a language selector to the existing UI.

Prefer placing it in an existing:

* Header
* Navbar
* Profile/settings area

Do not create a large new UI section just for language selection.

The selector should display languages using their native names:

```text
English
हिन्दी
ಕನ್ನಡ
తెలుగు
தமிழ்
മലയാളം
मराठी
বাংলা
```

When the user changes the language:

```text
Language Selector
        ↓
Change Application Language
        ↓
Update UI Text
        ↓
Save Language Preference
```

The entire application should update without requiring the user to manually reload the page.

---

# 4. TRANSLATE THE ENTIRE FRONTEND

Do NOT translate only the landing page.

Find every user-visible string in the entire application.

Translate:

* Login
* Signup
* Registration
* Logout
* Navigation
* Dashboard
* Patient dashboard
* Doctor dashboard
* Admin dashboard
* Profile
* Settings
* Forms
* Buttons
* Labels
* Placeholders
* Validation messages
* Error messages
* Success messages
* Notifications
* Appointment screens
* Patient records
* Doctor records
* Cases
* Prescriptions
* Treatment plans
* Search
* Filters
* Tables
* Modals
* Confirmation dialogs
* File upload UI
* Empty states
* Loading states
* Authentication messages
* Admin verification screens
* Help/instruction text
* Any other user-visible text

Search the complete codebase for hard-coded UI strings.

Do not leave English strings scattered throughout components.

---

# 5. USE A PROPER INTERNATIONALIZATION SYSTEM

Do NOT implement multilingual support using hundreds of:

```javascript
if (language === "hi") ...
```

statements.

Use a proper i18n architecture.

For example:

```text
src/
  i18n/
    index.js
    locales/
      en.json
      hi.json
      kn.json
      te.json
      ta.json
      ml.json
      mr.json
      bn.json
```

Use translation keys such as:

```json
{
  "common": {
    "login": "Login",
    "logout": "Logout",
    "save": "Save",
    "cancel": "Cancel",
    "search": "Search"
  },
  "auth": {
    "email": "Email",
    "password": "Password",
    "login": "Login",
    "signup": "Sign Up"
  }
}
```

Then components should use translation keys rather than hard-coded strings.

Example:

```javascript
t("common.login")
```

instead of:

```javascript
"Login"
```

Adapt the implementation to the framework already used by the project.

If the project already uses an i18n library, reuse it rather than introducing another unnecessary system.

---

# 6. FIREBASE LANGUAGE PREFERENCE

Because the application already uses Firebase, store the user's selected language in their Firestore profile.

For example:

```text
users/{uid}

{
  name: "...",
  role: "patient",
  language: "kn"
}
```

When the user changes language:

```text
Language changed
      ↓
Update local application state
      ↓
Update Firestore user profile
```

When the user logs in again:

```text
Firebase Authentication
        ↓
Load users/{uid}
        ↓
Read language preference
        ↓
Initialize application language
```

If the user is not logged in, use the browser/device language or English as the default.

---

# 7. LANGUAGE PERSISTENCE

The selected language must persist.

Use:

```text
Authenticated user
→ Firestore preference

Unauthenticated user
→ localStorage
```

Example:

```text
User selects Kannada
        ↓
Application changes to Kannada
        ↓
Save "kn"
        ↓
Refresh page
        ↓
Application remains Kannada
```

Do not reset the language to English whenever the page refreshes.

---

# 8. BROWSER LANGUAGE DETECTION

On the first visit, detect the user's browser language.

For example:

```text
hi-IN → Hindi
kn-IN → Kannada
te-IN → Telugu
ta-IN → Tamil
ml-IN → Malayalam
mr-IN → Marathi
bn-IN → Bengali
en-* → English
```

If the browser language is unsupported, default to English.

Once the user manually selects a language, their selection must take priority over automatic detection.

---

# 9. DYNAMIC CONTENT

Be careful with dynamic data.

For example:

```text
Patient Name
Doctor Name
Appointment Date
Prescription
Medical Record
```

User-generated data should NOT automatically be translated.

Translate only the application's UI labels.

For example:

```text
Patient: Rahul
Doctor: Dr. Sharma
```

should become:

```text
ರೋಗಿ: Rahul
ವೈದ್ಯರು: Dr. Sharma
```

The patient's actual name remains unchanged.

---

# 10. DATES, NUMBERS AND FORMATTING

Use locale-aware formatting where appropriate.

Examples:

```javascript
Intl.DateTimeFormat()
Intl.NumberFormat()
```

Dates should respect the selected language/locale where appropriate.

Do not break existing date functionality.

---

# 11. MEDICAL TERMINOLOGY

This is a healthcare application.

Do NOT blindly machine-translate medical terminology if doing so could change its meaning.

Maintain consistent terminology across the application.

Important medical terms should have carefully selected translations.

For example, maintain consistency for concepts such as:

```text
Patient
Doctor
Diagnosis
Prescription
Treatment
Medical History
Symptoms
Appointment
Clinical Record
Allergies
Medications
```

Do not translate medical data itself unless the application explicitly provides a translation feature.

---

# 12. AYURVEDIC TERMINOLOGY

The application is related to Ayurvedic clinical workflows.

Preserve established Ayurvedic terms such as:

```text
Prakriti
Vikriti
Dosha
Vata
Pitta
Kapha
Koshtha
Agni
Ama
```

Do not incorrectly translate or transliterate these terms merely for the sake of translation.

Where appropriate, provide localized explanatory labels while preserving the original Ayurvedic terminology.

---

# 13. FORMS AND VALIDATION

All validation messages must also be translated.

For example:

English:

```text
Email is required
Password must be at least 6 characters
Invalid email address
```

Hindi:

```text
ईमेल आवश्यक है
पासवर्ड कम से कम 6 अक्षरों का होना चाहिए
अमान्य ईमेल पता
```

Do this for every supported language.

---

# 14. FIREBASE ERROR MESSAGES

Do not display raw Firebase error messages such as:

```text
auth/user-not-found
auth/wrong-password
auth/email-already-in-use
```

Instead map Firebase errors to translation keys.

Example:

```javascript
authErrors.userNotFound
authErrors.invalidCredentials
authErrors.emailAlreadyUsed
```

This ensures authentication errors are multilingual.

---

# 15. NOTIFICATIONS

Notifications shown by the application should also use the selected language.

For example:

```text
Appointment booked successfully
```

should have corresponding translations.

However, do not modify user-generated notification content unnecessarily.

---

# 16. RTL / TEXT DIRECTION

The currently required languages are left-to-right.

Nevertheless, architect the i18n system so RTL languages can be added later.

Do not introduce unnecessary RTL changes now.

---

# 17. UI TEXT OVERFLOW

Some translated languages may require more space than English.

After implementing translations, inspect:

* Buttons
* Cards
* Tables
* Navigation
* Headings
* Modals
* Forms
* Dropdowns

Make only small responsive adjustments where translated text causes overflow.

Do NOT redesign the interface.

The UI must remain responsive on:

* Desktop
* Tablet
* Mobile

---

# 18. NO TRANSLATION OF CODE IDENTIFIERS

Do NOT translate:

* Firebase collection names
* Firestore field names
* JavaScript variable names
* Function names
* API identifiers
* Firebase UIDs
* Document IDs
* Storage paths
* Database keys

For example:

```text
users
appointments
patients
doctors
createdAt
updatedAt
patientId
doctorId
```

must remain unchanged.

Only user-facing text should be translated.

---

# 19. DO NOT BREAK FIREBASE

The existing Firebase backend must continue working.

Verify that multilingual support does not break:

* Firebase Authentication
* Signup
* Login
* Logout
* Role detection
* Firestore
* Patient records
* Doctor records
* Appointments
* Prescriptions
* Notifications
* File uploads
* Admin functionality
* Security rules

Language preference should be treated as an additional user profile field rather than replacing existing data.

---

# 20. FALLBACK SYSTEM

If a translation is missing, do NOT display:

```text
undefined
```

or a blank UI.

Use:

```text
Selected language
        ↓
Translation exists?
    YES → Show translation
    NO  → Show English fallback
```

The application should never become unusable because a translation is missing.

---

# 21. TRANSLATION FILE QUALITY

Create complete translation files.

Do not create fake placeholder translations such as:

```text
"Login": "Login"
```

for every language.

Every translation should be meaningful and appropriate for the target language.

Keep translation keys identical across all language files.

Example:

```text
en.json
hi.json
kn.json
te.json
ta.json
ml.json
mr.json
bn.json
```

should contain the same key structure.

---

# 22. ACCESSIBILITY

Make the language selector accessible.

Support:

* Keyboard navigation
* Screen readers
* Clear language names
* Proper labels
* Focus states

Do not rely only on flags to represent languages.

Use the language's native name.

---

# 23. PERFORMANCE

Do not unnecessarily load massive translation files if the application architecture allows lazy loading.

Prefer:

```text
Load English initially
        ↓
Load selected language
        ↓
Cache translation
```

However, do not overengineer this.

For a hackathon application, a simple and reliable implementation is more important than a complex optimization system.

---

# 24. REMOVE HARDCODED USER-FACING STRINGS

After implementation, scan the complete frontend for remaining hard-coded UI strings.

Check:

```text
JS
JSX
TS
TSX
HTML
components
pages
modals
alerts
toasts
forms
```

Any meaningful user-visible string should use the translation system.

Static branding/product names can remain unchanged.

---

# 25. TEST EVERY LANGUAGE

Test the complete application in:

```text
English
Hindi
Kannada
Telugu
Tamil
Malayalam
Marathi
Bengali
```

For each language verify:

* Login
* Signup
* Logout
* Dashboard
* Navigation
* Profile
* Forms
* Validation
* Appointments
* Patient records
* Doctor features
* Admin features
* Notifications
* Search
* Filters
* Modals
* File upload
* Error messages
* Empty states
* Loading states

---

# 26. FINAL REQUIREMENT

Do NOT tell me multilingual support is complete if only the language dropdown changes.

The requirement is:

```text
Language Selection
        ↓
Entire frontend changes language
        ↓
All pages translated
        ↓
All forms translated
        ↓
All errors translated
        ↓
All buttons translated
        ↓
All notifications translated
        ↓
Language preference persists
        ↓
Firebase continues working
```

The existing English version must remain fully functional.

The final result should be a **production-quality multilingual healthcare frontend** that preserves the current design and functionality while allowing users to switch languages seamlessly.

## FINAL OUTPUT

After implementation:

1. Show which files were modified.
2. Show the supported languages.
3. Confirm that all major pages/components use the translation system.
4. Confirm that language preference persists.
5. Confirm Firebase functionality still works.
6. Identify any strings that could not reasonably be translated.
7. Do not provide unnecessary explanations or generate unnecessary files.
8. Prioritize working implementation over documentation.
