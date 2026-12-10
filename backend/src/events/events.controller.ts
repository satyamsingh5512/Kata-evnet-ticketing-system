import { Controller, Get } from '@nestjs/common';

@Controller('events')
export class EventsController {
  @Get()
  findUpcoming() {
    return { items: [], total: 0, page: 1, pageSize: 20 };
  }
}
