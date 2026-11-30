import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  StreamableFile,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../shared/http/decorators/current-user.decorator';
import { AuthUser, JwtAuthGuard } from '../../../shared/http/guards/jwt-auth.guard';
import {
  CreateExpenseUseCase,
  GetAttachmentUseCase,
  GetExpenseUseCase,
  ListExpensesUseCase,
  UploadAttachmentUseCase,
} from '../application/expense.use-cases';
import { loadEnv } from '../../../config/env';
import {
  AttachmentResponseDto,
  CreateExpenseDto,
  ExpenseListResponseDto,
  ExpenseResponseDto,
  ListExpensesQueryDto,
} from './dto/expense.dto';
import { toAttachmentDto, toExpenseDto } from './mappers/expense.mapper';

@ApiTags('expenses')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('groups/:groupId/expenses')
export class ExpensesController {
  constructor(
    private readonly createExpense: CreateExpenseUseCase,
    private readonly listExpenses: ListExpensesUseCase,
    private readonly getExpense: GetExpenseUseCase,
    private readonly uploadAttachment: UploadAttachmentUseCase,
    private readonly getAttachment: GetAttachmentUseCase,
  ) {}

  @Post()
  async create(
    @CurrentUser() user: AuthUser,
    @Param('groupId', ParseUUIDPipe) groupId: string,
    @Body() dto: CreateExpenseDto,
  ): Promise<ExpenseResponseDto> {
    return toExpenseDto(await this.createExpense.execute({ ...dto, groupId, userId: user.id }));
  }

  @Get()
  async list(
    @CurrentUser() user: AuthUser,
    @Param('groupId', ParseUUIDPipe) groupId: string,
    @Query() query: ListExpensesQueryDto,
  ): Promise<ExpenseListResponseDto> {
    const { items, total } = await this.listExpenses.execute(groupId, user.id, query.limit ?? 20, query.offset ?? 0);
    return { items: items.map(toExpenseDto), total };
  }

  @Get(':expenseId')
  async get(
    @CurrentUser() user: AuthUser,
    @Param('groupId', ParseUUIDPipe) groupId: string,
    @Param('expenseId', ParseUUIDPipe) expenseId: string,
  ): Promise<ExpenseResponseDto> {
    return toExpenseDto(await this.getExpense.execute(groupId, expenseId, user.id));
  }

  @Put(':expenseId/attachment')
  @ApiConsumes('multipart/form-data')
  @ApiBody({ schema: { type: 'object', properties: { file: { type: 'string', format: 'binary' } } } })
  // memoryStorage (default). multer corta archivos enormes; la regla de negocio (5 MB) se valida también en el caso de uso.
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: loadEnv().attachmentMaxBytes + 1 } }))
  async upload(
    @CurrentUser() user: AuthUser,
    @Param('groupId', ParseUUIDPipe) groupId: string,
    @Param('expenseId', ParseUUIDPipe) expenseId: string,
    @UploadedFile() file: Express.Multer.File | undefined,
  ): Promise<AttachmentResponseDto> {
    if (!file) throw new BadRequestException('Falta el campo "file"');
    return toAttachmentDto(await this.uploadAttachment.execute({ groupId, expenseId, userId: user.id, file }));
  }

  @Get(':expenseId/attachment')
  async download(
    @CurrentUser() user: AuthUser,
    @Param('groupId', ParseUUIDPipe) groupId: string,
    @Param('expenseId', ParseUUIDPipe) expenseId: string,
  ): Promise<StreamableFile> {
    const { meta, data } = await this.getAttachment.execute(groupId, expenseId, user.id);
    return new StreamableFile(data, { type: meta.mimeType, disposition: `inline; filename="${meta.storageKey}"` });
  }
}
