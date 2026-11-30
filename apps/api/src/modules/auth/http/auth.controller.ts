import { Body, Controller, Get, HttpCode, NotFoundException, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../../shared/http/decorators/current-user.decorator';
import { AuthUser, JwtAuthGuard } from '../../../shared/http/guards/jwt-auth.guard';
import { LoginUserUseCase } from '../application/login-user.use-case';
import { RegisterUserUseCase } from '../application/register-user.use-case';
import { UserRepository } from '../domain/user.repository';
import { AuthResponseDto, LoginDto, RegisterDto, UserResponseDto } from './dto/auth.dto';
import { toUserDto } from './mappers/user.mapper';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly register: RegisterUserUseCase,
    private readonly login: LoginUserUseCase,
    private readonly users: UserRepository,
  ) {}

  @Post('register')
  async doRegister(@Body() dto: RegisterDto): Promise<AuthResponseDto> {
    const { accessToken, user } = await this.register.execute(dto);
    return { accessToken, user: toUserDto(user) };
  }

  @Post('login')
  @HttpCode(200)
  async doLogin(@Body() dto: LoginDto): Promise<AuthResponseDto> {
    const { accessToken, user } = await this.login.execute(dto);
    return { accessToken, user: toUserDto(user) };
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  async me(@CurrentUser() current: AuthUser): Promise<UserResponseDto> {
    const user = await this.users.findById(current.id);
    if (!user) throw new NotFoundException();
    return toUserDto(user);
  }

  // JWT sin estado: el logout real es que el cliente descarte el token (limitación documentada).
  @Post('logout')
  @HttpCode(204)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  logout(): void {
    return;
  }
}
