import { Module } from '@nestjs/common';
import { MonitoringController } from './monitoring.controller';
import { MonitoringService } from './monitoring.service';
import { MonitoringRepository } from './monitoring.repository';

@Module({
    controllers: [MonitoringController],
    providers: [MonitoringService, MonitoringRepository],
    exports: [MonitoringService],
})
export class MonitoringModule {}
