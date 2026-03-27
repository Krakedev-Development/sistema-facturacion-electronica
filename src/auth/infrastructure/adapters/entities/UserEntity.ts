export class UserEntity {
  constructor(
    public id: string,
    public email: string,
    public username: string,
    public password: string,
    public branch_office_id: string,
    public allowed_branches?: string[],
    public status?: string,
    public roles?: string[],
    public is_active?: boolean,
    public created_at?: Date,
    public updated_at?: Date,
  ) {}
}
