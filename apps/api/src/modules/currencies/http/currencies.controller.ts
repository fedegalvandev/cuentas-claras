import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { listCurrencies } from '../../../shared/domain/currency';
import { CurrencyResponseDto } from './dto/currency.dto';

@ApiTags('currencies')
@Controller('currencies')
export class CurrenciesController {
  @Get()
  list(): CurrencyResponseDto[] {
    return listCurrencies();
  }
}
