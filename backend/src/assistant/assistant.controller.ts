import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { AuthenticatedUser } from '../auth/auth.guard.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import {
  assistantMessageSchema,
  type AssistantMessageInput,
  confirmAssistantBookingSchema,
  type ConfirmAssistantBookingInput,
} from './assistant.schemas.js';
import { AssistantService } from './assistant.service.js';

@Controller('assistant')
export class AssistantController {
  constructor(private readonly assistant: AssistantService) {}

  @Post('messages')
  @UseGuards(ThrottlerGuard)
  reply(@CurrentUser() user: AuthenticatedUser, @Body({ schema: assistantMessageSchema }) input: AssistantMessageInput) {
    return this.assistant.reply(user.id, input);
  }

  @Post('bookings/confirm')
  confirmBooking(
    @CurrentUser() user: AuthenticatedUser,
    @Body({ schema: confirmAssistantBookingSchema }) input: ConfirmAssistantBookingInput,
  ) {
    return this.assistant.confirmBooking(user.id, input);
  }
}
