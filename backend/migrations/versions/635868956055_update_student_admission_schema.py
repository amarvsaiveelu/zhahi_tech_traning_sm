"""Update student admission schema

Revision ID: 635868956055
Revises: 535868956054
Create Date: 2026-07-16 00:00:00.000000
"""

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision = '635868956055'
down_revision = '535868956054'
branch_labels = None
depends_on = None


def upgrade() -> None:

    op.create_table(
        'students_new',
        sa.Column('id', sa.CHAR(length=32), primary_key=True, nullable=False),
        sa.Column('user_id', sa.CHAR(length=32), nullable=True),
        sa.Column('name', sa.VARCHAR(), nullable=False),
        sa.Column('date_of_birth', sa.DATE(), nullable=False),
        sa.Column('mobile_no', sa.VARCHAR(), nullable=False),
        sa.Column('email', sa.VARCHAR(), nullable=False),
        sa.Column('institute_name', sa.VARCHAR(), nullable=True),
        sa.Column('work_experience', sa.VARCHAR(), nullable=True),
        sa.Column('qualification', sa.VARCHAR(), nullable=True),
        sa.Column('year_of_completion', sa.INTEGER(), nullable=True),
        sa.Column('address', sa.VARCHAR(), nullable=False),
        sa.Column('joining_date', sa.DATE(), nullable=False),
        sa.Column('batch', sa.VARCHAR(), nullable=False),
        sa.Column('mode', sa.VARCHAR(), nullable=False),
        sa.Column('course_name', sa.VARCHAR(), nullable=False),
        sa.Column('time', sa.TIME(), nullable=True),
        sa.Column('english', sa.VARCHAR(), nullable=True),
        sa.Column('certificate_no', sa.VARCHAR(), nullable=True),
        sa.Column('issue_date', sa.DATE(), nullable=True),
        sa.Column('collected_date', sa.DATE(), nullable=True),
        sa.Column('proof', sa.JSON(), nullable=True),
        sa.ForeignKeyConstraint(['user_id'], ['users.id']),
        sa.UniqueConstraint('user_id'),
        sa.UniqueConstraint('email'),
    )

    op.execute(
        """
        INSERT INTO students_new (
            id, user_id, name, date_of_birth, mobile_no, email,
            institute_name, work_experience, qualification, year_of_completion,
            address, joining_date, batch, mode, course_name, time,
            english, certificate_no, issue_date, collected_date, proof
        )
        SELECT
            s.id,
            s.user_id,
            COALESCE(NULLIF(TRIM(u.first_name || ' ' || u.last_name), ''), s.enrollment_number),
            s.date_of_birth,
            s.contact_number,
            u.email,
            NULL,
            NULL,
            NULL,
            NULL,
            s.address,
            DATE('now'),
            'Morning',
            'Online',
            'Python Full Stack',
            NULL,
            NULL,
            NULL,
            NULL,
            NULL,
            NULL
        FROM students s
        LEFT JOIN users u ON s.user_id = u.id
        """
    )

    op.drop_table('students')
    op.rename_table('students_new', 'students')

    op.create_index(op.f('ix_students_name'), 'students', ['name'], unique=False)
    op.create_index(op.f('ix_students_mobile_no'), 'students', ['mobile_no'], unique=False)
    op.create_index(op.f('ix_students_batch'), 'students', ['batch'], unique=False)
    op.create_index(op.f('ix_students_mode'), 'students', ['mode'], unique=False)
    op.create_index(op.f('ix_students_course_name'), 'students', ['course_name'], unique=False)
    op.create_index(op.f('ix_students_email'), 'students', ['email'], unique=False)


def downgrade() -> None:

    op.create_table(
        'students_old',
        sa.Column('id', sa.CHAR(length=32), primary_key=True, nullable=False),
        sa.Column('user_id', sa.CHAR(length=32), nullable=True),
        sa.Column('enrollment_number', sa.VARCHAR(), nullable=False),
        sa.Column('date_of_birth', sa.DATE(), nullable=False),
        sa.Column('contact_number', sa.VARCHAR(), nullable=False),
        sa.Column('address', sa.VARCHAR(), nullable=False),
        sa.Column('guardian_name', sa.VARCHAR(), nullable=False),
        sa.ForeignKeyConstraint(['user_id'], ['users.id']),
        sa.UniqueConstraint('user_id'),
    )

    op.execute(
        """
        INSERT INTO students_old (
            id, user_id, enrollment_number, date_of_birth, contact_number, address, guardian_name
        )
        SELECT
            id,
            user_id,
            name,
            date_of_birth,
            mobile_no,
            address,
            ''
        FROM students
        """
    )

    op.drop_table('students')
    op.rename_table('students_old', 'students')
