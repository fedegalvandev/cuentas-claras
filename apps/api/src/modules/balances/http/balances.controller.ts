import { Controller, Get, Param, ParseUUIDPipe, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../shared/http/decorators/current-user.decorator';
import { AuthUser, JwtAuthGuard } from '../../../shared/http/guards/jwt-auth.guard';
import { GetBalancesUseCase } from '../application/get-balances.use-case';
import { BalancesResponseDto } from './dto/balance.dto';

@ApiTags('balances')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('groups/:groupId/balances')
export class BalancesController {
  constructor(private readonly getBalances: GetBalancesUseCase) {}

  @Get()
  async get(
    @CurrentUser() user: AuthUser,
    @Param('groupId', ParseUUIDPipe) groupId: string,
  ): Promise<BalancesResponseDto> {
    const balances = await this.getBalances.execute(groupId, user.id);
    // Mapper inline (DTO + Mapper): bigint -> number para JSON.
    return {
      currencies: balances.map((b) => ({
        currency: b.currency,
        members: b.members.map((m) => ({ ...m, netMinor: Number(m.netMinor) })),
        settlements: b.settlements.map((s) => ({ ...s, amountMinor: Number(s.amountMinor) })),
      })),
    };
  }
}
