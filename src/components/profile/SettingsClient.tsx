"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { ExternalLink, KeyRound, Save, Shield, Sliders, User } from "lucide-react";
import type {
  AssistantLanguage,
  EditorKeybinding,
  ProgrammingLanguage,
  ThemeMode,
  UserRole,
} from "@prisma/client";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Select } from "@/components/ui/Select";
import { Switch } from "@/components/ui/Switch";
import { Badge } from "@/components/ui/Badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { Tabs } from "@/components/ui/Tabs";
import { useToast } from "@/components/ui/Toast";
import { useTheme, type ThemePreference } from "@/components/theme/ThemeProvider";

export interface SettingsInitialData {
  id: string;
  name: string;
  username: string;
  email: string;
  role: UserRole;
  bio: string;
  location: string;
  websiteUrl: string;
  githubHandle: string;
  isProfilePublic: boolean;
  hasPassword: boolean;
  preferences: {
    theme: ThemeMode;
    preferredLanguage: ProgrammingLanguage;
    editorFontSize: number;
    editorTabSize: number;
    editorKeybinding: EditorKeybinding;
    hellbotLanguage: AssistantLanguage;
    emailNotifications: boolean;
    practiceReminderTime: string;
  };
}

export function SettingsClient({
  initialData,
}: {
  initialData: SettingsInitialData;
}) {
  const router = useRouter();
  const { update: updateSession } = useSession();
  const { pushToast } = useToast();
  const { setTheme } = useTheme();

  // Profile state
  const [name, setName] = useState(initialData.name);
  const [username, setUsername] = useState(initialData.username);
  const [bio, setBio] = useState(initialData.bio);
  const [location, setLocation] = useState(initialData.location);
  const [websiteUrl, setWebsiteUrl] = useState(initialData.websiteUrl);
  const [githubHandle, setGithubHandle] = useState(initialData.githubHandle);
  const [isProfilePublic, setIsProfilePublic] = useState(
    initialData.isProfilePublic,
  );
  const [savingProfile, setSavingProfile] = useState(false);

  // Preferences state
  const [prefTheme, setPrefTheme] = useState<ThemeMode>(
    initialData.preferences.theme,
  );
  const [preferredLanguage, setPreferredLanguage] =
    useState<ProgrammingLanguage>(initialData.preferences.preferredLanguage);
  const [editorFontSize, setEditorFontSize] = useState(
    initialData.preferences.editorFontSize,
  );
  const [editorTabSize, setEditorTabSize] = useState<2 | 4>(
    initialData.preferences.editorTabSize === 4 ? 4 : 2,
  );
  const [editorKeybinding, setEditorKeybinding] = useState<EditorKeybinding>(
    initialData.preferences.editorKeybinding,
  );
  const [hellbotLanguage, setHellbotLanguage] = useState<AssistantLanguage>(
    initialData.preferences.hellbotLanguage,
  );
  const [emailNotifications, setEmailNotifications] = useState(
    initialData.preferences.emailNotifications,
  );
  const [practiceReminderTime, setPracticeReminderTime] = useState(
    initialData.preferences.practiceReminderTime,
  );
  const [savingPrefs, setSavingPrefs] = useState(false);

  // Security state
  const [hasPassword, setHasPassword] = useState(initialData.hasPassword);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          section: "profile",
          data: {
            name,
            username,
            bio,
            location,
            websiteUrl,
            githubHandle,
            isProfilePublic,
          },
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        pushToast({
          variant: "error",
          title: "Profile update failed",
          description: payload.error || "Please check your inputs.",
        });
        return;
      }

      setUsername(payload.user.username);
      await updateSession();
      router.refresh();

      pushToast({
        variant: "success",
        title: "Profile updated",
        description: `Settings saved for @${payload.user.username}.`,
      });
    } catch {
      pushToast({
        variant: "error",
        title: "Network error",
        description: "Could not save profile changes.",
      });
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleSavePreferences(e: FormEvent) {
    e.preventDefault();
    setSavingPrefs(true);
    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          section: "preferences",
          data: {
            theme: prefTheme,
            preferredLanguage,
            editorFontSize: Number(editorFontSize),
            editorTabSize,
            editorKeybinding,
            hellbotLanguage,
            emailNotifications,
            practiceReminderTime,
          },
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        pushToast({
          variant: "error",
          title: "Preferences update failed",
          description: payload.error || "Please check your selections.",
        });
        return;
      }

      setTheme(prefTheme.toLowerCase() as ThemePreference);
      router.refresh();

      pushToast({
        variant: "success",
        title: "Preferences saved",
        description: "Theme and compiler defaults synced to your account.",
      });
    } catch {
      pushToast({
        variant: "error",
        title: "Network error",
        description: "Could not update account preferences.",
      });
    } finally {
      setSavingPrefs(false);
    }
  }

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault();
    setSavingPassword(true);
    try {
      const response = await fetch("/api/profile/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        pushToast({
          variant: "error",
          title: "Password update rejected",
          description: payload.error || "Verify your current password.",
        });
        return;
      }

      setHasPassword(true);
      setCurrentPassword("");
      setNewPassword("");
      pushToast({
        variant: "success",
        title: "Credentials updated",
        description: "Your password hash has been rotated securely.",
      });
    } catch {
      pushToast({
        variant: "error",
        title: "Network error",
        description: "Could not update password.",
      });
    } finally {
      setSavingPassword(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-line pb-6 sm:flex-row sm:items-center">
        <div>
          <div className="mb-1.5 flex items-center gap-2">
            <Badge variant="crimson">ACCOUNT CONFIGURATION</Badge>
            <Badge variant="outline">{initialData.role}</Badge>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Developer Settings
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Manage identity, profile visibility, workspace preferences, and credentials.
          </p>
        </div>

        <Link
          href={`/u/${username || initialData.username}`}
          className="inline-flex h-9 items-center gap-2 rounded-md border border-line-strong bg-surface px-3.5 font-mono text-xs font-medium text-ink transition-colors hover:bg-elevated"
        >
          <span>View Public Dossier</span>
          <ExternalLink className="h-3.5 w-3.5 text-orange" />
        </Link>
      </div>

      <Tabs
        tabs={[
          {
            id: "profile",
            label: "Profile & Privacy",
            content: (
              <Card>
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-crimson" />
                    <CardTitle>Identity & Visibility</CardTitle>
                  </div>
                  <CardDescription>
                    Control how other competitive programmers discover your profile.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSaveProfile} className="space-y-5">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <Input
                        name="name"
                        label="Display Name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                      />
                      <Input
                        name="username"
                        label="Unique Handle"
                        mono
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        hint="Lowercase letters, numbers, _ and -"
                        required
                      />
                    </div>

                    <Textarea
                      name="bio"
                      label="Developer Bio"
                      placeholder="Algorithms, systems programming, C++20 & Rust..."
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      hint={`${bio.length}/500 characters`}
                    />

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <Input
                        name="location"
                        label="Location"
                        placeholder="Bengaluru / Remote"
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                      />
                      <Input
                        name="githubHandle"
                        label="GitHub Handle"
                        mono
                        placeholder="octocat"
                        value={githubHandle}
                        onChange={(e) => setGithubHandle(e.target.value)}
                      />
                      <Input
                        name="websiteUrl"
                        label="Website"
                        mono
                        placeholder="https://example.dev"
                        value={websiteUrl}
                        onChange={(e) => setWebsiteUrl(e.target.value)}
                      />
                    </div>

                    <div className="rounded-md border border-line bg-code p-4">
                      <Switch
                        id="profile-visibility"
                        checked={isProfilePublic}
                        onCheckedChange={setIsProfilePublic}
                        label="Public Profile Visibility"
                        description="When disabled, only you and platform administrators can access /u/your-handle."
                      />
                    </div>

                    <div className="flex justify-end">
                      <Button type="submit" loading={savingProfile}>
                        <Save className="h-4 w-4" />
                        Save Profile
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            ),
          },
          {
            id: "preferences",
            label: "Editor & Preferences",
            content: (
              <Card>
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <Sliders className="h-4 w-4 text-orange" />
                    <CardTitle>Compiler & Interface Defaults</CardTitle>
                  </div>
                  <CardDescription>
                    Persisted across sessions and applied automatically when entering problems.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSavePreferences} className="space-y-5">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <Select
                        name="theme"
                        label="Interface Theme"
                        value={prefTheme}
                        onChange={(e) => setPrefTheme(e.target.value as ThemeMode)}
                      >
                        <option value="DARK">Obsidian Dark</option>
                        <option value="LIGHT">High-Contrast Light</option>
                        <option value="SYSTEM">Follow System</option>
                      </Select>

                      <Select
                        name="preferredLanguage"
                        label="Default Language"
                        value={preferredLanguage}
                        onChange={(e) =>
                          setPreferredLanguage(e.target.value as ProgrammingLanguage)
                        }
                      >
                        <option value="CPP20">C++20</option>
                        <option value="CPP23">C++23</option>
                        <option value="CPP17">C++17</option>
                        <option value="C">C (GCC)</option>
                        <option value="PYTHON">Python 3</option>
                        <option value="JAVA">Java</option>
                        <option value="JAVASCRIPT">JavaScript (Node)</option>
                        <option value="TYPESCRIPT">TypeScript</option>
                        <option value="GO">Go</option>
                        <option value="RUST">Rust</option>
                      </Select>

                      <Select
                        name="editorFontSize"
                        label="Editor Font Size"
                        value={String(editorFontSize)}
                        onChange={(e) => setEditorFontSize(Number(e.target.value))}
                      >
                        {[12, 13, 14, 15, 16, 18, 20].map((size) => (
                          <option key={size} value={size}>
                            {size}px
                          </option>
                        ))}
                      </Select>

                      <Select
                        name="editorTabSize"
                        label="Indentation Size"
                        value={String(editorTabSize)}
                        onChange={(e) =>
                          setEditorTabSize(Number(e.target.value) === 4 ? 4 : 2)
                        }
                      >
                        <option value="2">2 Spaces</option>
                        <option value="4">4 Spaces</option>
                      </Select>

                      <Select
                        name="editorKeybinding"
                        label="Keybinding Mode"
                        value={editorKeybinding}
                        onChange={(e) =>
                          setEditorKeybinding(e.target.value as EditorKeybinding)
                        }
                      >
                        <option value="STANDARD">Standard VS Code</option>
                        <option value="VIM">Vim Mode</option>
                        <option value="EMACS">Emacs Mode</option>
                      </Select>

                      <Select
                        name="hellbotLanguage"
                        label="HellBot Mentor Language"
                        value={hellbotLanguage}
                        onChange={(e) =>
                          setHellbotLanguage(e.target.value as AssistantLanguage)
                        }
                      >
                        <option value="ENGLISH">English</option>
                        <option value="HINGLISH">Hinglish (English + Hindi)</option>
                      </Select>
                    </div>

                    <div className="grid grid-cols-1 gap-4 rounded-md border border-line bg-code p-4 sm:grid-cols-2 sm:items-center">
                      <Switch
                        id="email-notifications"
                        checked={emailNotifications}
                        onCheckedChange={setEmailNotifications}
                        label="Contest & Streak Notifications"
                        description="Receive reminders and contest window alerts."
                      />
                      <Input
                        name="practiceReminderTime"
                        label="Daily Practice Reminder (24h)"
                        mono
                        placeholder="20:30"
                        value={practiceReminderTime}
                        onChange={(e) => setPracticeReminderTime(e.target.value)}
                        hint="Optional HH:MM format"
                      />
                    </div>

                    <div className="flex justify-end">
                      <Button type="submit" loading={savingPrefs}>
                        <Save className="h-4 w-4" />
                        Save Preferences
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            ),
          },
          {
            id: "security",
            label: "Security & Access",
            content: (
              <Card>
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <Shield className="h-4 w-4 text-crimson" />
                    <CardTitle>Authentication & Credentials</CardTitle>
                  </div>
                  <CardDescription>
                    Signed in as <code className="font-mono text-ink">{initialData.email}</code>.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleChangePassword} className="space-y-4">
                    {hasPassword && (
                      <Input
                        name="currentPassword"
                        type="password"
                        label="Current Password"
                        autoComplete="current-password"
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        required
                      />
                    )}
                    <Input
                      name="newPassword"
                      type="password"
                      label={hasPassword ? "New Password" : "Set Account Password"}
                      autoComplete="new-password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      hint="Minimum 8 characters with at least 1 letter and 1 digit."
                      required
                    />
                    <div className="flex justify-end">
                      <Button type="submit" loading={savingPassword}>
                        <KeyRound className="h-4 w-4" />
                        {hasPassword ? "Rotate Password" : "Enable Password Login"}
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            ),
          },
        ]}
      />
    </div>
  );
}
