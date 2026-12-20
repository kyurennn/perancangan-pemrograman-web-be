import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Tasks & Auth (E2E)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const testEmail = `e2e-${randomUUID()}@example.com`;
  let accessToken = '';
  let createdTaskId = '';

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    app.useGlobalFilters(new HttpExceptionFilter());
    await app.init();

    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    if (createdTaskId) {
      await prisma.task.deleteMany({ where: { id: createdTaskId } });
    }
    await prisma.user.deleteMany({ where: { email: testEmail } });
    await app.close();
  });

  it('GET /tasks tanpa token -> 401', async () => {
    await request(app.getHttpServer()).get('/tasks').expect(401);
  });

  it('POST /auth/register membuat user dan mengembalikan accessToken', async () => {
    const res = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: testEmail, password: 'Password123!' })
      .expect(201);

    expect(res.body.accessToken).toEqual(expect.any(String));
    accessToken = res.body.accessToken;
  });

  it('POST /tasks tanpa title -> 400', async () => {
    await request(app.getHttpServer())
      .post('/tasks')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ title: '' })
      .expect(400);
  });

  it('POST /tasks body valid + token -> 201', async () => {
    const res = await request(app.getHttpServer())
      .post('/tasks')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ title: 'E2E task', priority: 'high' })
      .expect(201);

    expect(res.body.id).toEqual(expect.any(String));
    expect(res.body.title).toBe('E2E task');
    createdTaskId = res.body.id;
  });

  it('GET /tasks dengan token -> 200 dan memuat task yang dibuat', async () => {
    const res = await request(app.getHttpServer())
      .get('/tasks')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(Array.isArray(res.body)).toBe(true);
    expect(
      res.body.some((t: { id: string }) => t.id === createdTaskId),
    ).toBe(true);
  });

  it('PATCH /tasks/:id menandai task selesai', async () => {
    const res = await request(app.getHttpServer())
      .patch(`/tasks/${createdTaskId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ done: true })
      .expect(200);

    expect(res.body.done).toBe(true);
  });

  it('DELETE /tasks/:id -> 204', async () => {
    await request(app.getHttpServer())
      .delete(`/tasks/${createdTaskId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(204);
  });

  it('GET /tasks/:id setelah dihapus -> 404', async () => {
    await request(app.getHttpServer())
      .get(`/tasks/${createdTaskId}`)
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(404);

    createdTaskId = '';
  });
});
