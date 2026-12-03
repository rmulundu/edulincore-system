import { AnyColumn, asc, eq, ilike, inArray, SQL, sql } from 'drizzle-orm';
import { PgTableWithColumns } from 'drizzle-orm/pg-core';
import { isMysqlDialect } from './dialect.ts';

type DbRunner = {
  select: (...args: any[]) => any;
  insert: (...args: any[]) => any;
  update: (...args: any[]) => any;
  delete: (...args: any[]) => any;
};

export function ciLike(column: AnyColumn | SQL, pattern: string): SQL {
  if (isMysqlDialect()) {
    return sql`LOWER(${column}) LIKE LOWER(${pattern})`;
  }
  return ilike(column, pattern);
}

export async function insertReturning<TTable extends PgTableWithColumns<any>>(
  runner: DbRunner,
  table: TTable,
  values: TTable['$inferInsert'] | Array<TTable['$inferInsert']>
): Promise<Array<TTable['$inferSelect']>> {
  if (Array.isArray(values) && values.length === 0) {
    return [];
  }

  if (!isMysqlDialect()) {
    return (await runner.insert(table).values(values).returning()) as Array<TTable['$inferSelect']>;
  }

  const rowsToInsert = Array.isArray(values) ? values : [values];
  const insertedIds: number[] = [];

  for (const row of rowsToInsert) {
    const [result] = await runner.insert(table).values(row);
    const id = Number((result as { insertId?: number | bigint }).insertId ?? 0);
    if (id > 0) insertedIds.push(id);
  }

  if (insertedIds.length === 0) return [];

  const idCol = (table as unknown as { id: AnyColumn }).id;
  return (await runner
    .select()
    .from(table)
    .where(inArray(idCol, insertedIds))
    .orderBy(asc(idCol))) as Array<TTable['$inferSelect']>;
}

export async function insertIgnore<TTable extends PgTableWithColumns<any>>(
  runner: DbRunner,
  table: TTable,
  values: TTable['$inferInsert'] | Array<TTable['$inferInsert']>
): Promise<void> {
  if (Array.isArray(values) && values.length === 0) {
    return;
  }

  if (!isMysqlDialect()) {
    await runner.insert(table).values(values).onConflictDoNothing();
    return;
  }

  await runner.insert(table).values(values).ignore();
}

export async function updateReturning<TTable extends PgTableWithColumns<any>>(
  runner: DbRunner,
  table: TTable,
  setValues: Partial<TTable['$inferInsert']>,
  whereClause: SQL | undefined
): Promise<Array<TTable['$inferSelect']>> {
  if (!isMysqlDialect()) {
    const query = runner.update(table).set(setValues);
    const targeted = whereClause ? query.where(whereClause) : query;
    return (await targeted.returning()) as Array<TTable['$inferSelect']>;
  }

  const idCol = (table as unknown as { id: AnyColumn }).id;
  const selectQuery = runner.select({ id: idCol }).from(table);
  const matched = (whereClause ? await selectQuery.where(whereClause) : await selectQuery) as Array<{
    id: number;
  }>;

  if (matched.length === 0) return [];
  const ids = matched.map((m) => Number(m.id));

  await runner.update(table).set(setValues).where(inArray(idCol, ids));
  return (await runner
    .select()
    .from(table)
    .where(inArray(idCol, ids))
    .orderBy(asc(idCol))) as Array<TTable['$inferSelect']>;
}

export async function deleteReturning<TTable extends PgTableWithColumns<any>>(
  runner: DbRunner,
  table: TTable,
  whereClause: SQL | undefined
): Promise<Array<TTable['$inferSelect']>> {
  if (!isMysqlDialect()) {
    const query = runner.delete(table);
    const targeted = whereClause ? query.where(whereClause) : query;
    return (await targeted.returning()) as Array<TTable['$inferSelect']>;
  }

  const selectQuery = runner.select().from(table);
  const existing = (whereClause ? await selectQuery.where(whereClause) : await selectQuery) as Array<
    TTable['$inferSelect'] & { id: number }
  >;

  if (existing.length === 0) return [];
  const idCol = (table as unknown as { id: AnyColumn }).id;
  const ids = existing.map((r) => Number(r.id));
  await runner.delete(table).where(inArray(idCol, ids));
  return existing;
}

export async function upsertUserByUid<TTable extends PgTableWithColumns<any>>(
  runner: DbRunner,
  table: TTable,
  uid: string,
  email: string,
  displayName: string | null
): Promise<TTable['$inferSelect']> {
  if (!isMysqlDialect()) {
    const uidCol = (table as unknown as { uid: AnyColumn }).uid;
    const result = await runner
      .insert(table)
      .values({ uid, email, displayName })
      .onConflictDoUpdate({
        target: uidCol,
        set: {
          email,
          ...(displayName ? { displayName } : {}),
        },
      })
      .returning();
    return result[0];
  }

  const uidCol = (table as unknown as { uid: AnyColumn }).uid;
  await runner
    .insert(table)
    .values({ uid, email, displayName })
    .onDuplicateKeyUpdate({
      set: {
        email,
        ...(displayName ? { displayName } : {}),
      },
    });
  const [row] = await runner.select().from(table).where(eq(uidCol, uid)).limit(1);
  return row;
}

export async function upsertMarksChunk<TTable extends PgTableWithColumns<any>>(
  runner: DbRunner,
  table: TTable,
  chunk: Array<TTable['$inferInsert']>
): Promise<void> {
  if (chunk.length === 0) return;

  if (!isMysqlDialect()) {
    const t = table as unknown as {
      enrollmentId: AnyColumn;
      subjectId: AnyColumn;
      term: AnyColumn;
      academicYear: AnyColumn;
      assessmentType: AnyColumn;
      schoolId: AnyColumn;
    };
    await runner
      .insert(table)
      .values(chunk)
      .onConflictDoUpdate({
        target: [
          t.enrollmentId,
          t.subjectId,
          t.term,
          t.academicYear,
          t.assessmentType,
          t.schoolId,
        ],
        set: {
          score: sql`excluded.score`,
          absent: sql`excluded.absent`,
          teacherId: sql`excluded.teacher_id`,
          enteredBy: sql`excluded.entered_by`,
          className: sql`excluded.class_name`,
        },
      });
    return;
  }

  await runner
    .insert(table)
    .values(chunk)
    .onDuplicateKeyUpdate({
      set: {
        score: sql`VALUES(score)`,
        absent: sql`VALUES(absent)`,
        teacherId: sql`VALUES(teacher_id)`,
        enteredBy: sql`VALUES(entered_by)`,
        className: sql`VALUES(class_name)`,
      },
    });
}
