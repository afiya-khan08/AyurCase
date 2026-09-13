import { FormEvent, useState } from "react";
import {
  createUserWithEmailAndPassword,
  updateProfile,
} from "firebase/auth";
import {
  doc,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";

import Icon from "../components/shared/Icon";
import { auth, db } from "../firebase";

interface RegisterProps {
  role: "patient" | "doctor";
  onBack: () => void;
  onSuccess: (role: "patient" | "doctor") => void;
}

interface FormData {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;

  dateOfBirth: string;
  gender: string;
  address: string;

  specialization: string;
  registrationNumber: string;
  experience: string;
  clinicName: string;
  clinicAddress: string;
}

const initialFormData: FormData = {
  fullName: "",
  email: "",
  phone: "",
  password: "",
  confirmPassword: "",

  dateOfBirth: "",
  gender: "",
  address: "",

  specialization: "",
  registrationNumber: "",
  experience: "",
  clinicName: "",
  clinicAddress: "",
};

export default function Register({
  role,
  onBack,
  onSuccess,
}: RegisterProps) {
  const [formData, setFormData] = useState<FormData>(initialFormData);
  const [step, setStep] = useState<number>(1);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [successMessage, setSuccessMessage] = useState<string>("");

  const isDoctor = role === "doctor";

  const updateField = (
    field: keyof FormData,
    value: string
  ): void => {
    setFormData((previousData) => ({
      ...previousData,
      [field]: value,
    }));

    setError("");
    setSuccessMessage("");
  };

  const validateStepOne = (): boolean => {
    if (!formData.fullName.trim()) {
      setError("Please enter your full name.");
      return false;
    }

    if (!formData.email.trim()) {
      setError("Please enter your email address.");
      return false;
    }

    if (!formData.phone.trim()) {
      setError("Please enter your phone number.");
      return false;
    }

    if (!formData.password) {
      setError("Please enter a password.");
      return false;
    }

    if (formData.password.length < 6) {
      setError("Password must contain at least 6 characters.");
      return false;
    }

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match.");
      return false;
    }

    return true;
  };

  const validateStepTwo = (): boolean => {
    if (!formData.dateOfBirth) {
      setError("Please select your date of birth.");
      return false;
    }

    if (!formData.gender) {
      setError("Please select your gender.");
      return false;
    }

    if (!formData.address.trim()) {
      setError("Please enter your address.");
      return false;
    }

    if (isDoctor) {
      if (!formData.specialization.trim()) {
        setError("Please enter your specialization.");
        return false;
      }

      if (!formData.registrationNumber.trim()) {
        setError("Please enter your medical registration number.");
        return false;
      }

      if (!formData.experience.trim()) {
        setError("Please enter your years of experience.");
        return false;
      }

      if (!formData.clinicName.trim()) {
        setError("Please enter your clinic or hospital name.");
        return false;
      }

      if (!formData.clinicAddress.trim()) {
        setError("Please enter your clinic address.");
        return false;
      }
    }

    return true;
  };

  const handleNextStep = (): void => {
    setError("");

    if (step === 1) {
      if (!validateStepOne()) {
        return;
      }

      setStep(2);
      return;
    }

    if (step === 2) {
      if (!validateStepTwo()) {
        return;
      }

      setStep(3);
    }
  };

  const handlePreviousStep = (): void => {
    setError("");
    setSuccessMessage("");
    setStep((previousStep) => Math.max(previousStep - 1, 1));
  };

  const getFirebaseErrorMessage = (errorCode: string): string => {
    switch (errorCode) {
      case "auth/email-already-in-use":
        return "An account with this email already exists. Please log in instead.";

      case "auth/invalid-email":
        return "Please enter a valid email address.";

      case "auth/weak-password":
        return "Your password is too weak. Please use at least 6 characters.";

      case "auth/network-request-failed":
        return "Network error. Please check your internet connection and try again.";

      case "auth/operation-not-allowed":
        return "Email/password authentication is not enabled in Firebase Authentication.";

      case "permission-denied":
        return "Your account was created, but Firestore rejected the profile save. Please check your Firestore security rules.";

      case "failed-precondition":
        return "Firestore is not configured correctly. Please check whether your Firestore database has been created.";

      default:
        return "Something went wrong. Please try again.";
    }
  };

  const handleSubmit = async (
    event: FormEvent<HTMLFormElement>
  ): Promise<void> => {
    event.preventDefault();

    setError("");
    setSuccessMessage("");

    if (!validateStepOne() || !validateStepTwo()) {
      return;
    }

    if (role !== "patient" && role !== "doctor") {
      setError("Invalid registration role. Please go back and select a role.");
      return;
    }

    if (!auth) {
      setError("Firebase Authentication is not configured correctly.");
      return;
    }

    if (!db) {
      setError("Firestore is not configured correctly.");
      return;
    }

    setIsSubmitting(true);

    try {
      // 1. Create the user in Firebase Authentication
      const userCredential =
        await createUserWithEmailAndPassword(
          auth,
          formData.email.trim(),
          formData.password
        );

      const user = userCredential.user;

      // 2. Set the user's display name in Firebase Authentication
      await updateProfile(user, {
        displayName: formData.fullName.trim(),
      });

      // 3. Save additional user information in Firestore
      await setDoc(doc(db, "users", user.uid), {
        uid: user.uid,
        role: role,

        fullName: formData.fullName.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),

        dateOfBirth: formData.dateOfBirth,
        gender: formData.gender,
        address: formData.address.trim(),

        // Keep both fields for compatibility with the Login and Admin Portal.
        status: isDoctor ? "pending" : "active",
        verificationStatus: isDoctor ? "pending" : "approved",

        ...(isDoctor && {
          specialization: formData.specialization.trim(),
          registrationNumber: formData.registrationNumber.trim(),
          experience: formData.experience.trim(),
          clinicName: formData.clinicName.trim(),
          clinicAddress: formData.clinicAddress.trim(),
        }),

        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      // 4. Show an appropriate success message
      if (isDoctor) {
        setSuccessMessage(
          "Registration successful. Your doctor account is pending admin approval."
        );
      } else {
        setSuccessMessage(
          "Registration successful. Your account has been created."
        );
      }

      // 5. Move to the appropriate page after a short delay
      setTimeout(() => {
        onSuccess(role);
      }, 1200);
    } catch (firebaseError: unknown) {
      console.error("Registration error:", firebaseError);

      const errorCode =
        typeof firebaseError === "object" &&
          firebaseError !== null &&
          "code" in firebaseError
          ? String(
            (firebaseError as { code?: unknown }).code ?? ""
          )
          : "";

      setError(getFirebaseErrorMessage(errorCode));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F7F2] px-4 py-8">
      <div className="mx-auto w-full max-w-3xl">
        {/* Header */}
        <div className="mb-8 flex items-center justify-between">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-2 text-sm font-medium text-gray-600 transition hover:text-gray-900"
          >
            <Icon name="arrow-left" size={18} />
            Back
          </button>

          <div className="text-right">
            <p className="text-sm text-gray-500">Creating account as</p>
            <p className="font-semibold capitalize text-[#315C4A]">
              {role}
            </p>
          </div>
        </div>

        {/* Main Card */}
        <div className="rounded-2xl bg-white p-6 shadow-sm sm:p-10">
          {/* Title */}
          <div className="mb-8">
            <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-[#8B6F47]">
              AyurCase
            </p>

            <h1 className="text-3xl font-bold text-gray-900">
              Create your account
            </h1>

            <p className="mt-2 text-gray-600">
              Enter your details to get started with AyurCase.
            </p>
          </div>

          {/* Progress Indicator */}
          <div className="mb-8 flex items-center gap-3">
            {[1, 2, 3].map((stepNumber) => (
              <div
                key={stepNumber}
                className="flex flex-1 items-center gap-2"
              >
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${step >= stepNumber
                      ? "bg-[#315C4A] text-white"
                      : "bg-gray-100 text-gray-500"
                    }`}
                >
                  {stepNumber}
                </div>

                <div className="hidden text-sm text-gray-500 sm:block">
                  {stepNumber === 1 && "Account"}
                  {stepNumber === 2 && "Details"}
                  {stepNumber === 3 && "Review"}
                </div>

                {stepNumber < 3 && (
                  <div
                    className={`h-0.5 flex-1 ${step > stepNumber
                        ? "bg-[#315C4A]"
                        : "bg-gray-200"
                      }`}
                  />
                )}
              </div>
            ))}
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* Success Message */}
          {successMessage && (
            <div className="mb-6 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
              {successMessage}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            {/* Step 1: Account Information */}
            {step === 1 && (
              <div className="space-y-5">
                <div>
                  <label
                    htmlFor="fullName"
                    className="mb-2 block text-sm font-medium text-gray-700"
                  >
                    Full name
                  </label>

                  <input
                    id="fullName"
                    type="text"
                    value={formData.fullName}
                    onChange={(event) =>
                      updateField("fullName", event.target.value)
                    }
                    placeholder="Enter your full name"
                    className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none transition focus:border-[#315C4A] focus:ring-2 focus:ring-[#315C4A]/20"
                    disabled={isSubmitting}
                  />
                </div>

                <div>
                  <label
                    htmlFor="email"
                    className="mb-2 block text-sm font-medium text-gray-700"
                  >
                    Email address
                  </label>

                  <input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(event) =>
                      updateField("email", event.target.value)
                    }
                    placeholder="you@example.com"
                    className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none transition focus:border-[#315C4A] focus:ring-2 focus:ring-[#315C4A]/20"
                    disabled={isSubmitting}
                  />
                </div>

                <div>
                  <label
                    htmlFor="phone"
                    className="mb-2 block text-sm font-medium text-gray-700"
                  >
                    Phone number
                  </label>

                  <input
                    id="phone"
                    type="tel"
                    value={formData.phone}
                    onChange={(event) =>
                      updateField("phone", event.target.value)
                    }
                    placeholder="Enter your phone number"
                    className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none transition focus:border-[#315C4A] focus:ring-2 focus:ring-[#315C4A]/20"
                    disabled={isSubmitting}
                  />
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="password"
                      className="mb-2 block text-sm font-medium text-gray-700"
                    >
                      Password
                    </label>

                    <input
                      id="password"
                      type="password"
                      value={formData.password}
                      onChange={(event) =>
                        updateField("password", event.target.value)
                      }
                      placeholder="Minimum 6 characters"
                      className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none transition focus:border-[#315C4A] focus:ring-2 focus:ring-[#315C4A]/20"
                      disabled={isSubmitting}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="confirmPassword"
                      className="mb-2 block text-sm font-medium text-gray-700"
                    >
                      Confirm password
                    </label>

                    <input
                      id="confirmPassword"
                      type="password"
                      value={formData.confirmPassword}
                      onChange={(event) =>
                        updateField(
                          "confirmPassword",
                          event.target.value
                        )
                      }
                      placeholder="Re-enter your password"
                      className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none transition focus:border-[#315C4A] focus:ring-2 focus:ring-[#315C4A]/20"
                      disabled={isSubmitting}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleNextStep}
                  className="mt-4 w-full rounded-lg bg-[#315C4A] px-5 py-3 font-semibold text-white transition hover:bg-[#264A3B]"
                  disabled={isSubmitting}
                >
                  Continue
                </button>
              </div>
            )}

            {/* Step 2: Personal / Professional Details */}
            {step === 2 && (
              <div className="space-y-5">
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="dateOfBirth"
                      className="mb-2 block text-sm font-medium text-gray-700"
                    >
                      Date of birth
                    </label>

                    <input
                      id="dateOfBirth"
                      type="date"
                      value={formData.dateOfBirth}
                      onChange={(event) =>
                        updateField(
                          "dateOfBirth",
                          event.target.value
                        )
                      }
                      className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none transition focus:border-[#315C4A] focus:ring-2 focus:ring-[#315C4A]/20"
                      disabled={isSubmitting}
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="gender"
                      className="mb-2 block text-sm font-medium text-gray-700"
                    >
                      Gender
                    </label>

                    <select
                      id="gender"
                      value={formData.gender}
                      onChange={(event) =>
                        updateField("gender", event.target.value)
                      }
                      className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 outline-none transition focus:border-[#315C4A] focus:ring-2 focus:ring-[#315C4A]/20"
                      disabled={isSubmitting}
                    >
                      <option value="">Select gender</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                      <option value="prefer-not-to-say">
                        Prefer not to say
                      </option>
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="address"
                    className="mb-2 block text-sm font-medium text-gray-700"
                  >
                    Address
                  </label>

                  <textarea
                    id="address"
                    value={formData.address}
                    onChange={(event) =>
                      updateField("address", event.target.value)
                    }
                    placeholder="Enter your address"
                    rows={3}
                    className="w-full resize-none rounded-lg border border-gray-300 px-4 py-3 outline-none transition focus:border-[#315C4A] focus:ring-2 focus:ring-[#315C4A]/20"
                    disabled={isSubmitting}
                  />
                </div>

                {isDoctor && (
                  <>
                    <div>
                      <label
                        htmlFor="specialization"
                        className="mb-2 block text-sm font-medium text-gray-700"
                      >
                        Specialization
                      </label>

                      <input
                        id="specialization"
                        type="text"
                        value={formData.specialization}
                        onChange={(event) =>
                          updateField(
                            "specialization",
                            event.target.value
                          )
                        }
                        placeholder="For example: Ayurveda, Panchakarma"
                        className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none transition focus:border-[#315C4A] focus:ring-2 focus:ring-[#315C4A]/20"
                        disabled={isSubmitting}
                      />
                    </div>

                    <div className="grid gap-5 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="registrationNumber"
                          className="mb-2 block text-sm font-medium text-gray-700"
                        >
                          Medical registration number
                        </label>

                        <input
                          id="registrationNumber"
                          type="text"
                          value={formData.registrationNumber}
                          onChange={(event) =>
                            updateField(
                              "registrationNumber",
                              event.target.value
                            )
                          }
                          placeholder="Registration number"
                          className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none transition focus:border-[#315C4A] focus:ring-2 focus:ring-[#315C4A]/20"
                          disabled={isSubmitting}
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="experience"
                          className="mb-2 block text-sm font-medium text-gray-700"
                        >
                          Years of experience
                        </label>

                        <input
                          id="experience"
                          type="number"
                          min="0"
                          value={formData.experience}
                          onChange={(event) =>
                            updateField(
                              "experience",
                              event.target.value
                            )
                          }
                          placeholder="For example: 5"
                          className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none transition focus:border-[#315C4A] focus:ring-2 focus:ring-[#315C4A]/20"
                          disabled={isSubmitting}
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="clinicName"
                        className="mb-2 block text-sm font-medium text-gray-700"
                      >
                        Clinic or hospital name
                      </label>

                      <input
                        id="clinicName"
                        type="text"
                        value={formData.clinicName}
                        onChange={(event) =>
                          updateField(
                            "clinicName",
                            event.target.value
                          )
                        }
                        placeholder="Enter clinic or hospital name"
                        className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none transition focus:border-[#315C4A] focus:ring-2 focus:ring-[#315C4A]/20"
                        disabled={isSubmitting}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="clinicAddress"
                        className="mb-2 block text-sm font-medium text-gray-700"
                      >
                        Clinic address
                      </label>

                      <textarea
                        id="clinicAddress"
                        value={formData.clinicAddress}
                        onChange={(event) =>
                          updateField(
                            "clinicAddress",
                            event.target.value
                          )
                        }
                        placeholder="Enter clinic address"
                        rows={3}
                        className="w-full resize-none rounded-lg border border-gray-300 px-4 py-3 outline-none transition focus:border-[#315C4A] focus:ring-2 focus:ring-[#315C4A]/20"
                        disabled={isSubmitting}
                      />
                    </div>
                  </>
                )}

                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={handlePreviousStep}
                    className="flex-1 rounded-lg border border-gray-300 px-5 py-3 font-semibold text-gray-700 transition hover:bg-gray-50"
                    disabled={isSubmitting}
                  >
                    Back
                  </button>

                  <button
                    type="button"
                    onClick={handleNextStep}
                    className="flex-1 rounded-lg bg-[#315C4A] px-5 py-3 font-semibold text-white transition hover:bg-[#264A3B]"
                    disabled={isSubmitting}
                  >
                    Review
                  </button>
                </div>
              </div>
            )}

            {/* Step 3: Review and Submit */}
            {step === 3 && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-semibold text-gray-900">
                    Review your information
                  </h2>

                  <p className="mt-1 text-sm text-gray-600">
                    Please check your details before creating your account.
                  </p>
                </div>

                <div className="rounded-xl border border-gray-200 bg-gray-50 p-5">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <p className="text-xs font-medium uppercase text-gray-500">
                        Full name
                      </p>
                      <p className="mt-1 text-sm font-semibold text-gray-900">
                        {formData.fullName}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs font-medium uppercase text-gray-500">
                        Email
                      </p>
                      <p className="mt-1 text-sm font-semibold text-gray-900">
                        {formData.email}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs font-medium uppercase text-gray-500">
                        Phone
                      </p>
                      <p className="mt-1 text-sm font-semibold text-gray-900">
                        {formData.phone}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs font-medium uppercase text-gray-500">
                        Date of birth
                      </p>
                      <p className="mt-1 text-sm font-semibold text-gray-900">
                        {formData.dateOfBirth}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs font-medium uppercase text-gray-500">
                        Gender
                      </p>
                      <p className="mt-1 text-sm font-semibold capitalize text-gray-900">
                        {formData.gender}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs font-medium uppercase text-gray-500">
                        Account type
                      </p>
                      <p className="mt-1 text-sm font-semibold capitalize text-gray-900">
                        {role}
                      </p>
                    </div>

                    <div className="sm:col-span-2">
                      <p className="text-xs font-medium uppercase text-gray-500">
                        Address
                      </p>
                      <p className="mt-1 text-sm font-semibold text-gray-900">
                        {formData.address}
                      </p>
                    </div>

                    {isDoctor && (
                      <>
                        <div>
                          <p className="text-xs font-medium uppercase text-gray-500">
                            Specialization
                          </p>
                          <p className="mt-1 text-sm font-semibold text-gray-900">
                            {formData.specialization}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-medium uppercase text-gray-500">
                            Registration number
                          </p>
                          <p className="mt-1 text-sm font-semibold text-gray-900">
                            {formData.registrationNumber}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-medium uppercase text-gray-500">
                            Experience
                          </p>
                          <p className="mt-1 text-sm font-semibold text-gray-900">
                            {formData.experience} years
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-medium uppercase text-gray-500">
                            Clinic
                          </p>
                          <p className="mt-1 text-sm font-semibold text-gray-900">
                            {formData.clinicName}
                          </p>
                        </div>

                        <div className="sm:col-span-2">
                          <p className="text-xs font-medium uppercase text-gray-500">
                            Clinic address
                          </p>
                          <p className="mt-1 text-sm font-semibold text-gray-900">
                            {formData.clinicAddress}
                          </p>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                <div className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-700">
                  {isDoctor
                    ? "Your doctor account will require admin approval before you can access the doctor portal."
                    : "Your patient account will be active immediately after registration."}
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handlePreviousStep}
                    className="flex-1 rounded-lg border border-gray-300 px-5 py-3 font-semibold text-gray-700 transition hover:bg-gray-50"
                    disabled={isSubmitting}
                  >
                    Edit details
                  </button>

                  <button
                    type="submit"
                    className="flex-1 rounded-lg bg-[#315C4A] px-5 py-3 font-semibold text-white transition hover:bg-[#264A3B] disabled:cursor-not-allowed disabled:opacity-60"
                    disabled={isSubmitting}
                  >
                    {isSubmitting
                      ? "Creating account..."
                      : "Create account"}
                  </button>
                </div>
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}