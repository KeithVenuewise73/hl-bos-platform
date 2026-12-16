export interface Viewer {
  userId: string;
  email: string;
  name: string;
  workspaceId: string;
  workspaceName: string;
  role: string;
  kind: "keith" | "michelle" | "generic";
  emailConfirmed: boolean;
}
