-- CreateIndex
CREATE INDEX "Problem_isCustom_authorId_idx" ON "Problem"("isCustom", "authorId");

-- CreateIndex
CREATE INDEX "Problem_isPublished_isCustom_difficulty_idx" ON "Problem"("isPublished", "isCustom", "difficulty");
