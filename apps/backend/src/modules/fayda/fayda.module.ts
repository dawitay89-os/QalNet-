/**
 * fayda.module.ts
 *
 * Fayda (Ethiopian National ID) verification module.
 */

import { Module } from '@nestjs/common';
import { FaydaService } from './fayda.service';

@Module({
    providers: [FaydaService],
    exports: [FaydaService],
})
export class FaydaModule {}
