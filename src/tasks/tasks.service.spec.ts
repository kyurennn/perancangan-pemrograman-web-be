import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../prisma/prisma.service';
import { TasksService } from './tasks.service';

describe('TasksService', () => {
  let service: TasksService;

  const prismaMock = {
    task: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TasksService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get<TasksService>(TasksService);
  });

  it('findAll memanggil prisma.task.findMany dengan default pagination', async () => {
    prismaMock.task.findMany.mockResolvedValue([]);
    await service.findAll({});
    expect(prismaMock.task.findMany).toHaveBeenCalledWith({
      where: undefined,
      orderBy: { createdAt: 'desc' },
      skip: 0,
      take: 20,
    });
  });

  it('findOne melempar NotFoundException bila task tidak ada', async () => {
    prismaMock.task.findUnique.mockResolvedValue(null);
    await expect(service.findOne('tidak-ada')).rejects.toThrow(
      NotFoundException,
    );
  });
});
