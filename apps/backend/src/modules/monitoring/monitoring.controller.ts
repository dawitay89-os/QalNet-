import {
    Controller,
    Get,
    UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { MonitoringService } from './monitoring.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';

@ApiTags('Monitoring')
@Controller('api/v1/admin/monitoring')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin')
@ApiBearerAuth()
export class MonitoringController {
    constructor(private readonly monitoringService: MonitoringService) {}

    @Get('database')
    @ApiOperation({ summary: 'Get PostgreSQL database statistics' })
    @ApiResponse({ status: 200, description: 'Database stats retrieved.' })
    @ApiResponse({ status: 403, description: 'Forbidden — requires role admin.' })
    async getDatabase() {
        return this.monitoringService.getDatabaseStats();
    }

    @Get('connections')
    @ApiOperation({ summary: 'Get database connection statistics' })
    @ApiResponse({ status: 200, description: 'Connection stats retrieved.' })
    @ApiResponse({ status: 403, description: 'Forbidden — requires role admin.' })
    async getConnections() {
        return this.monitoringService.getConnectionStats();
    }

    @Get('activity')
    @ApiOperation({ summary: 'Get current session activity' })
    @ApiResponse({ status: 200, description: 'Activity stats retrieved.' })
    @ApiResponse({ status: 403, description: 'Forbidden — requires role admin.' })
    async getActivity() {
        return this.monitoringService.getActivityStats();
    }

    @Get('tables')
    @ApiOperation({ summary: 'Get table activity statistics' })
    @ApiResponse({ status: 200, description: 'Table stats retrieved.' })
    @ApiResponse({ status: 403, description: 'Forbidden — requires role admin.' })
    async getTables() {
        return this.monitoringService.getTableStats();
    }

    @Get('indexes')
    @ApiOperation({ summary: 'Get index usage statistics' })
    @ApiResponse({ status: 200, description: 'Index stats retrieved.' })
    @ApiResponse({ status: 403, description: 'Forbidden — requires role admin.' })
    async getIndexes() {
        return this.monitoringService.getIndexStats();
    }

    @Get('locks')
    @ApiOperation({ summary: 'Get lock contention statistics' })
    @ApiResponse({ status: 200, description: 'Lock stats retrieved.' })
    @ApiResponse({ status: 403, description: 'Forbidden — requires role admin.' })
    async getLocks() {
        return this.monitoringService.getLockStats();
    }

    @Get('size')
    @ApiOperation({ summary: 'Get database size' })
    @ApiResponse({ status: 200, description: 'Database size retrieved.' })
    @ApiResponse({ status: 403, description: 'Forbidden — requires role admin.' })
    async getSize() {
        return this.monitoringService.getDatabaseSize();
    }

    @Get('summary')
    @ApiOperation({ summary: 'Get all monitoring metrics in one payload' })
    @ApiResponse({ status: 200, description: 'Monitoring summary retrieved.' })
    @ApiResponse({ status: 403, description: 'Forbidden — requires role admin.' })
    async getSummary() {
        return this.monitoringService.getSummary();
    }
}
