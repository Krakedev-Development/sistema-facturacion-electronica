export class User {
  constructor(
    public readonly id: string,
    public readonly email: string,
    public readonly username: string,
    public readonly password: string,
    public readonly branch_office_id: string,
    public readonly allowed_branches?: string[],
    public readonly status?: string,
    public readonly roles?: string[],
    public readonly is_active?: boolean,
    public readonly created_at?: Date,
    public readonly updated_at?: Date,
  ) {}
}
