import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type UserDocument = User & Document;

@Schema({ timestamps: { createdAt: true, updatedAt: false } })
export class User {
  @Prop({ required: true })
  firstName: string;

  @Prop({ required: true })
  lastName: string;

  @Prop({ required: true, unique: true, index: true })
  email: string;

  @Prop({ required: true })
  passwordHash: string;

  @Prop({ required: true, enum: ['admin', 'member'], default: 'member' })
  role: string;

  @Prop({ type: Types.ObjectId, ref: 'Organization', required: true })
  organizationId: Types.ObjectId;

  @Prop({
    type: {
      theme: { type: String, default: 'light', enum: ['light', 'dark'] },
      tablePreferences: {
        type: {
          visibleColumns: { type: [String], default: ['firstName', 'lastName', 'email', 'role'] },
          defaultSort: { type: String, default: 'firstName' },
        },
        default: () => ({ visibleColumns: ['firstName', 'lastName', 'email', 'role'], defaultSort: 'firstName' }),
      },
      savedAt: { type: Date, default: Date.now },
    },
    default: () => ({
      theme: 'light',
      tablePreferences: {
        visibleColumns: ['firstName', 'lastName', 'email', 'role'],
        defaultSort: 'firstName',
      },
      savedAt: new Date(),
    }),
  })
  preferences: {
    theme: string;
    tablePreferences: {
      visibleColumns: string[];
      defaultSort: string;
    };
    savedAt: Date;
  };
}

export const UserSchema = SchemaFactory.createForClass(User);
