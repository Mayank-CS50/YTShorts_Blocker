# L1=[1,2,3]
# L2=['a','b','c']

# for i in range(len(L1)):
#     for j in range(i,len(L2)):
#         print(L1[i],L1[j])  

# for i in range(10):
#     print(i)
# print(i)
nums=[-2, 2, 4, 4, 4, 4, 5, 5]
L=[]
try:
    for i in range(len(nums)):
        if nums[i] not in L:
            L.append(nums[i])
        else:
            nums.pop(i)
except:
    print( (nums))