import { Mail, Building2, Briefcase, Calendar, Clock3 } from "lucide-react";
import { BackButton } from "@/components/ui/back-button";
import { requireUser } from "@/lib/auth";
import { getShiftConfig } from "@/lib/org-settings";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ChangePasswordForm } from "@/components/auth/change-password-form";
import { EditProfileForm } from "@/components/auth/edit-profile-form";

export default async function UserProfilePage() {
  const [user, shift] = await Promise.all([requireUser(), getShiftConfig()]);

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <BackButton />
        <div>
          <h1 className="text-xl font-semibold text-ops-text">My Profile</h1>
          <p className="text-xs text-ops-text-muted">Employee details, shift schedule, and security.</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <div>
            <CardTitle className="text-lg">{user.name}</CardTitle>
            <p className="text-xs text-ops-text-muted">{user.jobTitle}</p>
          </div>
          <Badge variant={user.role === "ADMIN_HR" ? "info" : "neutral"}>
            {user.role === "ADMIN_HR" ? "Admin/HR" : "User"}
          </Badge>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="flex items-center gap-3 text-ops-text">
            <Mail className="h-4 w-4 text-ops-primary shrink-0" aria-hidden="true" />
            <span>{user.email}</span>
          </div>
          <div className="flex items-center gap-3 text-ops-text">
            <Building2 className="h-4 w-4 text-ops-primary shrink-0" aria-hidden="true" />
            <span>{user.department}</span>
          </div>
          <div className="flex items-center gap-3 text-ops-text">
            <Briefcase className="h-4 w-4 text-ops-primary shrink-0" aria-hidden="true" />
            <span>{user.jobTitle}</span>
          </div>
          <div className="flex items-center gap-3 text-ops-text">
            <Calendar className="h-4 w-4 text-ops-primary shrink-0" aria-hidden="true" />
            <span>
              Joined{" "}
              {user.joinDate.toLocaleDateString("en-US", {
                year: "numeric",
                month: "short",
                day: "numeric",
              })}
            </span>
          </div>
          <div className="flex items-center gap-3 text-ops-text">
            <Clock3 className="h-4 w-4 text-ops-primary shrink-0" aria-hidden="true" />
            <span>
              Shift Schedule: {shift.shiftStart} – {shift.shiftEnd} ({shift.graceMinutes}m grace)
            </span>
          </div>
        </CardContent>
      </Card>

      <EditProfileForm initialName={user.name} initialEmail={user.email} />

      <ChangePasswordForm />
    </div>
  );
}
