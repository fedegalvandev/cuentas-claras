import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
  Max,
  Min,
} from 'class-validator';

export class CreateExpenseDto {
  @IsString()
  @Length(1, 200)
  description!: string;

  /** String decimal ("1500.50"), nunca número: evita floats en el camino. */
  @IsString()
  @Matches(/^\d+(\.\d+)?$/, { message: 'amount debe ser un string decimal, ej: "1500.50"' })
  amount!: string;

  @Matches(/^[A-Z]{3}$/, { message: 'currency debe ser un código ISO 4217 (ej: ARS)' })
  currency!: string;

  @IsUUID()
  paidByUserId!: string;

  @IsIn(['ALL', 'SELECTED'])
  splitMode!: 'ALL' | 'SELECTED';

  /** Requerido cuando splitMode = SELECTED. */
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(200)
  @IsUUID('all', { each: true })
  participantUserIds?: string[];

  /** YYYY-MM-DD. Si falta, el servidor usa la fecha UTC de hoy. */
  @IsOptional()
  @Matches(/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/, { message: 'expenseDate debe ser YYYY-MM-DD' })
  expenseDate?: string;
}

export class ListExpensesQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset?: number;
}

export class AttachmentResponseDto {
  id!: string;
  originalFilename!: string;
  mimeType!: string;
  sizeBytes!: number;
}

export class ExpenseResponseDto {
  id!: string;
  groupId!: string;
  description!: string;
  /** Unidad mínima (centavos). Seguro hasta Number.MAX_SAFE_INTEGER. */
  amountMinor!: number;
  currency!: string;
  paidBy!: { userId: string; displayName: string };
  expenseDate!: string;
  createdAt!: string;
  participants!: { userId: string; displayName: string; shareMinor: number }[];
  attachment!: AttachmentResponseDto | null;
}

export class ExpenseListResponseDto {
  items!: ExpenseResponseDto[];
  total!: number;
}
