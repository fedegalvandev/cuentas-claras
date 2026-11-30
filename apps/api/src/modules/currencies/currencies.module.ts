import { Module } from '@nestjs/common';
import { CurrenciesController } from './http/currencies.controller';

@Module({ controllers: [CurrenciesController] })
export class CurrenciesModule {}
