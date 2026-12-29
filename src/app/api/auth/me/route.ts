import { getSessionUser } from "@/lib/auth";
import { ok, handleError } from "@/lib/api-utils";

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) return ok({ authenticated: false });
    return ok({
      authenticated: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        profile: user.profile
          ? {
              age: user.profile.age,
              dateOfBirth: user.profile.dateOfBirth,
              gender: user.profile.gender,
              city: user.profile.city,
              preferredLanguage: user.profile.preferredLanguage,
              medicalHistory: user.profile.medicalHistory,
              existingConditions: user.profile.existingConditions,
              allergies: user.profile.allergies,
              currentMedications: user.profile.currentMedications,
              bloodGroup: user.profile.bloodGroup,
              onboardingCompleted: user.profile.onboardingCompleted,
              reminderPreference: user.profile.reminderPreference,
            }
          : null,
      },
    });
  } catch (err) {
    return handleError(err);
  }
}
