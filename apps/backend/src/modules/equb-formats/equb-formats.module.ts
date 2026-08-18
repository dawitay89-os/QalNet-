import { Module } from '@nestjs/common';
import { EqubFormatsController } from './equb-formats.controller';
import { EqubFormatsService } from './equb-formats.service';
import { EqubFormatsRepository } from './equb-formats.repository';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
    imports: [NotificationsModule],
    controllers: [EqubFormatsController],
    providers: [EqubFormatsService, EqubFormatsRepository],
    exports: [EqubFormatsService],
})
export class EqubFormatsModule {}
