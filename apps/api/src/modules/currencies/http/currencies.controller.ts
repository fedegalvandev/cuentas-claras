import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CurrencyInfo, listCurrencies } from '../../../shared/domain/currency';

@ApiTags('currencies')
@Controller('currencies')
export class CurrenciesController {
  @Get()
  list(): CurrencyInfo[] {
    return listCurrencies();
  }
}
