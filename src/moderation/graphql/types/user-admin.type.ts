import { Field, ID, ObjectType } from "@nestjs/graphql";

@ObjectType({ description: "User info for admin-only moderation views" })
export class UserAdmin {
  @Field(() => ID, { description: "User id (UUID)" })
  id!: string;

  @Field({ description: "Email" })
  email!: string;

  @Field(() => String, { description: "Username", nullable: true })
  username!: string | null;

  @Field({ description: "Role (USER/ADMIN)" })
  role!: string;
}
