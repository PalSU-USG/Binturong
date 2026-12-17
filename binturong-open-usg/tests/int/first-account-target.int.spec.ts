import { describe, expect, it } from 'vitest'

import { resolveFirstAccountTarget } from '../../scripts/create-first-account'

describe('first-account target selection', () => {
  it('targets the Postgres DATABASE_URL by default', () => {
    expect(
      resolveFirstAccountTarget({
        DATABASE_URL: 'postgresql://user:pass@db.example:6543/postgres',
      }),
    ).toEqual({
      provider: 'postgres',
      hostname: 'db.example',
      port: '6543',
      pathname: '/postgres',
      display: 'db.example:6543/postgres',
    })
  })

  it('defaults the Postgres port to 5432 in the display', () => {
    expect(
      resolveFirstAccountTarget({ DATABASE_URL: 'postgres://user:pass@db.example/my_db' }).display,
    ).toBe('db.example:5432/my_db')
  })

  it('rejects a MongoDB URL when Postgres mode is selected', () => {
    expect(() =>
      resolveFirstAccountTarget({ DATABASE_URL: 'mongodb://127.0.0.1:27017/app' }),
    ).toThrow('DATABASE_URL must be a PostgreSQL connection string')
  })

  it('targets the explicit local MongoDB URL in Mongo mode', () => {
    expect(
      resolveFirstAccountTarget({
        PAYLOAD_DB: 'mongodb',
        MONGODB_SCOPE: 'local',
        DATABASE_URL: 'mongodb://127.0.0.1:27017/binturong_mongo_test?replicaSet=rs0',
      }),
    ).toEqual({
      provider: 'mongodb',
      hostname: '127.0.0.1',
      port: '27017',
      pathname: '/binturong_mongo_test',
      display: '127.0.0.1:27017/binturong_mongo_test',
    })
  })

  it('falls back to the local replica-set default in Mongo mode', () => {
    expect(
      resolveFirstAccountTarget({ PAYLOAD_DB: 'mongodb', MONGODB_SCOPE: 'local' }).display,
    ).toBe('127.0.0.1:27017/binturong_mongo_proto')
  })

  it('targets an Atlas SRV URI and injects the prototype database', () => {
    const target = resolveFirstAccountTarget({
      PAYLOAD_DB: 'mongodb',
      MONGODB_URI: 'mongodb+srv://user:pass@cluster0.example.mongodb.net/?retryWrites=true',
    })
    expect(target.provider).toBe('mongodb')
    expect(target.hostname).toBe('cluster0.example.mongodb.net')
    expect(target.pathname).toBe('/binturong_mongo_proto')
  })

  it('ignores the removed MONGO_URI alias', () => {
    expect(() =>
      resolveFirstAccountTarget({
        PAYLOAD_DB: 'mongodb',
        MONGO_URI: 'mongodb+srv://user:pass@cluster0.example.net/db',
      }),
    ).toThrow(/no MongoDB connection string/)
  })

  it('rejects an unusable MongoDB URI instead of falling back', () => {
    expect(() =>
      resolveFirstAccountTarget({ PAYLOAD_DB: 'mongodb', MONGODB_URI: 'not-a-url' }),
    ).toThrow(/no MongoDB connection string/)
  })

  it('rejects MongoDB mode with no connection string outside local scope', () => {
    expect(() => resolveFirstAccountTarget({ PAYLOAD_DB: 'mongodb' })).toThrow(
      /no MongoDB connection string/,
    )
  })
})
