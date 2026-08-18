import { Body, Controller, Param, Post, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ReviewsService } from './reviews.service';

@Controller('products/:productId/reviews')
export class ReviewsController {
  constructor(private reviewsService: ReviewsService) {}

  @Post()
  @UseGuards(AuthGuard('jwt'))
  create(@Req() req, @Param('productId') productId: string, @Body() body: { rating: number; comment?: string }) {
    return this.reviewsService.create(req.user.userId, productId, body);
  }
}
